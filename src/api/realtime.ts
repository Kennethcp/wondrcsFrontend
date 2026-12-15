import { Device, type types as ms } from 'mediasoup-client'
import { io, type Socket } from 'socket.io-client'
import { apiOrigin } from './http'
import type { ApiIceServer } from './types'

// Socket.IO signaling and mediasoup audio for the agent (backend docs/realtime-api.md).
// - Agent socket: staff JWT, open while an AGENT is signed in → `agent_state`, `incoming_call`, `call_state`.
// - Call socket: `session.callToken` from POST /api/calls/:uuid/answer → call events + SFU negotiation.

const SIGNALING_PATH = '/ws/signaling'

export type SignalingError = Error & { code?: string }

/** Opens a Socket.IO connection to the signaling server; `token` is a staff JWT or a call token. */
export function connectSignaling(token: string, path = SIGNALING_PATH): Socket {
  return io(apiOrigin(), {
    path,
    auth: { token },
    transports: ['websocket'],
    reconnectionDelay: 2_000,
    reconnectionDelayMax: 10_000,
  })
}

type Ack<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } }

/** Emits an event and resolves with its acknowledgement `data` (rejects with `code` on `{ ok: false }`). */
export function emitAck<T>(socket: Socket, event: string, payload: unknown = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    socket.timeout(15_000).emit(event, payload, (err: Error | null, res: Ack<T>) => {
      if (err) return reject(Object.assign(new Error('Signaling timeout'), { code: 'TIMEOUT' }))
      if (res.ok) resolve(res.data)
      else reject(Object.assign(new Error(res.error.message), { code: res.error.code }))
    })
  })
}

/** Classifies the active ICE route as DIRECT (host/srflx/prflx) or RELAY (TURN). */
async function candidateType(transport: ms.Transport): Promise<'DIRECT' | 'RELAY'> {
  const stats = await transport.getStats()
  const candidates = new Map<string, { candidateType?: string; relayProtocol?: string }>()
  let pair: { localCandidateId?: string; remoteCandidateId?: string } | null = null
  stats.forEach((report) => {
    if (report.type === 'local-candidate' || report.type === 'remote-candidate') candidates.set(report.id, report)
    else if (report.type === 'candidate-pair' && report.state === 'succeeded' && report.nominated) pair = report
  })
  const nominated = pair as { localCandidateId?: string; remoteCandidateId?: string } | null
  if (!nominated) return 'DIRECT'
  const local = nominated.localCandidateId ? candidates.get(nominated.localCandidateId) : undefined
  const remote = nominated.remoteCandidateId ? candidates.get(nominated.remoteCandidateId) : undefined
  return local?.candidateType === 'relay' || Boolean(local?.relayProtocol) || remote?.candidateType === 'relay' ? 'RELAY' : 'DIRECT'
}

export type MediaSession = {
  /** Mutes/unmutes the microphone towards the caller. */
  setMicEnabled: (enabled: boolean) => void
  close: () => void
}

/**
 * Publishes the microphone and plays the caller's audio over the SFU
 * (docs/realtime-api.md §5). Call once the call socket is connected and the call is ONGOING.
 */
export async function startMedia(
  socket: Socket,
  iceServers: ApiIceServer[],
  mic: MediaStreamTrack,
  onRemoteStream: (stream: MediaStream) => void,
): Promise<MediaSession> {
  const { rtpCapabilities } = await emitAck<{ rtpCapabilities: ms.RtpCapabilities }>(socket, 'get_rtp_capabilities')
  const device = new Device()
  await device.load({ routerRtpCapabilities: rtpCapabilities })

  const transportOptions = { iceServers: iceServers as RTCIceServer[] }

  const sendParams = await emitAck<ms.TransportOptions>(socket, 'create_transport', { direction: 'send' })
  const sendTransport = device.createSendTransport({ ...sendParams, ...transportOptions })
  sendTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
    emitAck(socket, 'connect_transport', { transportId: sendTransport.id, dtlsParameters })
      .then(() => callback())
      .catch(errback)
  })
  sendTransport.on('produce', ({ rtpParameters }, callback, errback) => {
    emitAck<{ producerId: string }>(socket, 'produce', { transportId: sendTransport.id, rtpParameters })
      .then(({ producerId }) => callback({ id: producerId }))
      .catch(errback)
  })

  const recvParams = await emitAck<ms.TransportOptions>(socket, 'create_transport', { direction: 'recv' })
  const recvTransport = device.createRecvTransport({ ...recvParams, ...transportOptions })
  recvTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
    emitAck(socket, 'connect_transport', { transportId: recvTransport.id, dtlsParameters })
      .then(() => callback())
      .catch(errback)
  })

  let consumer: ms.Consumer | null = null
  const tryConsume = async () => {
    const { consumer: params } = await emitAck<{
      consumer: { id: string; producerId: string; kind: 'audio'; rtpParameters: ms.RtpParameters } | null
    }>(socket, 'consume', { transportId: recvTransport.id, rtpCapabilities: device.rtpCapabilities })
    if (!params) return // The caller is not producing yet; `producer_ready` will follow.
    consumer?.close()
    consumer = await recvTransport.consume(params)
    onRemoteStream(new MediaStream([consumer.track]))
    await emitAck(socket, 'resume_consumer', { consumerId: consumer.id })
  }
  const onProducerReady = () => void tryConsume().catch(() => undefined)
  socket.on('producer_ready', onProducerReady)

  sendTransport.on('connectionstatechange', (state) => {
    if (state === 'connected') {
      void candidateType(sendTransport)
        .then((type) => emitAck(socket, 'media_connected', { candidateType: type }))
        .catch(() => undefined)
    } else if (state === 'disconnected' || state === 'failed') {
      void emitAck(socket, 'media_disconnected').catch(() => undefined)
    }
  })

  const producer = await sendTransport.produce({ track: mic, codecOptions: { opusDtx: true } })
  await tryConsume()

  return {
    setMicEnabled: (enabled) => (enabled ? producer.resume() : producer.pause()),
    close: () => {
      socket.off('producer_ready', onProducerReady)
      consumer?.close()
      producer.close()
      sendTransport.close()
      recvTransport.close()
    },
  }
}
