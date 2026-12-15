import { useEffect, useEffectEvent, useReducer, useRef } from 'react'
import type { Socket } from 'socket.io-client'
import {
  addTicketNote,
  answerCall,
  blockCard,
  createCallSession,
  createTicket as createTicketApi,
  endCall,
  getCallEvents,
  listCallCards,
  listCalls,
  listCustomerCalls,
  listTickets,
  rejectCall,
  reportFraud as reportFraudApi,
  saveCallNotes,
  setMyAvailability,
  verifyCaller,
} from '../api/endpoints'
import { errorMessage, getAuthToken, reportUnauthorized } from '../api/http'
import { recentCallLine, toCaller, toDebitCard, toTicket, toTimelineEvent } from '../api/mappers'
import { toIsoDate } from '../lib/time'
import { connectSignaling, startMedia, type MediaSession } from '../api/realtime'
import type { ApiAvailability, ApiCardBlocked, ApiIncomingCall, ApiRealtimeSession, ApiStaff, ApiStaffCall } from '../api/types'
import type { AgentStatus, BlockReason, CallSession, GuestAnswers, TicketCategory } from '../types'

/**
 * Agent Console state, live from the backend (docs/realtime-api.md):
 * - the agent socket (staff JWT) brings availability (`agent_state`), rings (`incoming_call`) and call changes;
 * - answering opens a call socket (`session.callToken`) for the caller's audio and in-call events;
 * - every action is a REST call (answer, reject, end, notes, verify, cards, block, fraud report, tickets).
 */

/** Backend CALL_RING_TIMEOUT_SEC and AGENT_WRAP_UP_SEC (defaults). */
export const RING_SECONDS = 30
export const WRAP_UP_SECONDS = 30
/** Guest verification attempts allowed by the backend. */
export const MAX_VERIFY_ATTEMPTS = 3
const NOTES_AUTOSAVE_MS = 1_500
const FINAL_STATUSES = new Set(['ENDED', 'FAILED', 'CANCELLED', 'MISSED'])

export const BLOCK_REASON_LABEL: Record<BlockReason, string> = {
  LOST: 'Hilang',
  STOLEN: 'Dicuri',
  FRAUD: 'Penipuan',
  OTHER: 'Lainnya',
}

export type NewTicket = {
  category: TicketCategory
  subject: string
  publicNote: string
  internalNote: string
}

type State = {
  availability: ApiAvailability
  statusSince: number
  /** Agent socket connected (calls can be routed to this browser). */
  connected: boolean
  call: CallSession | null
}

type Action =
  | { type: 'agentState'; availability: ApiAvailability; since: number }
  | { type: 'connection'; connected: boolean }
  | { type: 'ring'; incoming: ApiIncomingCall }
  | { type: 'update'; uuid: string; update: (call: CallSession) => CallSession }
  | { type: 'clear'; uuid: string }

function newSession(incoming: ApiIncomingCall): CallSession {
  const caller = toCaller(incoming)
  const failed = incoming.call.failedVerifications
  return {
    uuid: incoming.call.uuid,
    phase: incoming.call.status === 'ONGOING' ? 'active' : 'ringing',
    caller,
    // Count down to the backend's ring timeout, not to when this browser heard about it.
    ringAt: Date.parse(incoming.ringExpiresAt) - RING_SECONDS * 1000,
    answeredAt: incoming.call.answeredAt ? Date.parse(incoming.call.answeredAt) : undefined,
    muted: false,
    onHold: false,
    consent: 'pending',
    mediaConnected: false,
    timeline: [],
    attempts: Array.from({ length: failed }, () => ({ ok: false, reason: 'Data tidak cocok' })),
    verified: incoming.call.verificationStatus === 'LOGGED_IN' || incoming.call.verificationStatus === 'VERIFIED',
    cards: [],
    openTickets: [],
    fraudReported: false,
    actionCardPushed: false,
    notes: incoming.call.agentNotes ?? '',
    ticketIds: [],
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'agentState': {
      // The backend ended the wrap-up buffer (or the agent went offline): the call screen closes.
      const wrapUpOver = state.call?.phase === 'wrapUp' && action.availability !== 'WRAP_UP' && action.availability !== 'BUSY'
      return { ...state, availability: action.availability, statusSince: action.since, call: wrapUpOver ? null : state.call }
    }
    case 'connection':
      return { ...state, connected: action.connected }
    case 'ring':
      // A call on screen is never replaced (a replayed ring of the same call included).
      if (state.call && (state.call.phase !== 'ringing' || state.call.uuid === action.incoming.call.uuid)) return state
      return { ...state, call: newSession(action.incoming) }
    case 'update':
      return state.call?.uuid === action.uuid ? { ...state, call: action.update(state.call) } : state
    case 'clear':
      return state.call?.uuid === action.uuid ? { ...state, call: null } : state
  }
}

const statusOf = (availability: ApiAvailability): AgentStatus =>
  availability === 'AWAY' ? 'away' : availability === 'OFFLINE' ? 'offline' : 'available'

/** Resources of the answered call; closed when the call screen goes away. */
type CallLink = { uuid: string; socket: Socket | null; media: MediaSession | null; mic: MediaStreamTrack | null; audio: HTMLAudioElement }

/** Stops the microphone and the caller's audio (the call socket stays for wrap-up events). */
function stopMedia(l: CallLink | null) {
  if (!l) return
  l.media?.close()
  l.media = null
  l.mic?.stop()
  l.mic = null
  l.audio.pause()
  l.audio.srcObject = null
}

/** Closes everything of the call `uuid`, if it is the one linked. */
function closeLink(ref: { current: CallLink | null }, uuid: string | undefined) {
  const l = ref.current
  if (!l || l.uuid !== uuid) return
  stopMedia(l)
  l.socket?.disconnect()
  ref.current = null
}

export function useAgentConsole(
  staff: ApiStaff,
  {
    notify,
    onDataChanged,
  }: {
    notify: (message: string) => void
    /** History or tickets changed on the backend (call ended, ticket created). */
    onDataChanged: () => void
  },
) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    availability: staff.agent?.availability ?? 'OFFLINE',
    statusSince: staff.agent ? Date.parse(staff.agent.statusChangedAt) : Date.now(),
    connected: false,
    call: null,
  }))
  const link = useRef<CallLink | null>(null)
  /** Notes last known to be on the backend, per call. */
  const savedNotes = useRef<{ uuid: string; notes: string } | null>(null)
  const { call } = state

  const update = (uuid: string, fn: (c: CallSession) => CallSession) => dispatch({ type: 'update', uuid, update: fn })
  const fail = (prefix: string, error: unknown) => notify(`${prefix}: ${errorMessage(error)}`)

  const refreshTimeline = async (uuid: string) => {
    try {
      const events = await getCallEvents(uuid)
      update(uuid, (c) => ({ ...c, timeline: events.map(toTimelineEvent) }))
    } catch {
      // The timeline is informative; a failed refresh is retried on the next event.
    }
  }

  /** Cards, Customer 360 history and open tickets, once the caller is identified. */
  const loadCallerData = async (uuid: string, cif: string | undefined) => {
    const jobs: Promise<unknown>[] = [
      listCallCards(uuid)
        .then((cards) => update(uuid, (c) => ({ ...c, cards: cards.map(toDebitCard) })))
        .catch((e) => fail('Gagal memuat kartu nasabah', e)),
    ]
    if (cif) {
      const from = new Date(Date.now() - 30 * 86_400_000).toISOString()
      jobs.push(
        listCustomerCalls(cif, { from, pageSize: 20 })
          .then((page) =>
            update(uuid, (c) => ({
              ...c,
              caller: {
                ...c.caller,
                profile: {
                  calls30d: page.total,
                  recent: page.items.filter((x) => x.uuid !== uuid).slice(0, 3).map(recentCallLine),
                },
              },
            })),
          )
          .catch(() => undefined),
        listTickets({ cif, status: ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER'], pageSize: 20 })
          .then((page) => update(uuid, (c) => ({ ...c, openTickets: page.items.map((t) => toTicket(t)) })))
          .catch(() => undefined),
      )
    }
    await Promise.all(jobs)
  }

  const onCallState = useEffectEvent((next: ApiStaffCall) => {
    const current = state.call
    if (!current || current.uuid !== next.uuid) return
    if (current.phase === 'ringing' && next.status !== 'RINGING' && next.status !== 'ONGOING') {
      // Rejected, ring timeout or cancelled by the caller: the ring modal closes.
      dispatch({ type: 'clear', uuid: next.uuid })
      return
    }
    if (current.phase === 'active' && FINAL_STATUSES.has(next.status)) {
      stopMedia(link.current)
      update(next.uuid, (c) => ({
        ...c,
        phase: 'wrapUp',
        endedAt: next.endedAt ? Date.parse(next.endedAt) : Date.now(),
        muted: false,
        onHold: false,
        mediaConnected: false,
      }))
      if (next.status === 'FAILED') notify('Panggilan terputus')
      else if (next.endedBy === 'CALLER') notify('Nasabah mengakhiri panggilan')
      onDataChanged()
    }
    update(next.uuid, (c) => ({
      ...c,
      verified: next.verificationStatus === 'LOGGED_IN' || next.verificationStatus === 'VERIFIED' || c.verified,
      candidateType: next.candidateType ?? c.candidateType,
    }))
    void refreshTimeline(next.uuid)
  })

  // Agent socket: open while signed in.
  useEffect(() => {
    const token = getAuthToken()
    if (!token) return
    const socket = connectSignaling(token)
    socket.on('connect', () => dispatch({ type: 'connection', connected: true }))
    socket.on('disconnect', () => dispatch({ type: 'connection', connected: false }))
    socket.on('connect_error', (err: Error & { data?: { code?: string } }) => {
      dispatch({ type: 'connection', connected: false })
      if (err.data?.code === 'UNAUTHORIZED') reportUnauthorized()
    })
    socket.on('agent_state', (s: { availability: ApiAvailability; statusChangedAt: string }) =>
      dispatch({ type: 'agentState', availability: s.availability, since: Date.parse(s.statusChangedAt) }),
    )
    socket.on('incoming_call', (incoming: ApiIncomingCall) => dispatch({ type: 'ring', incoming }))
    socket.on('call_state', (c: ApiStaffCall) => onCallState(c))
    return () => {
      socket.disconnect()
    }
  }, [])

  // Close the call socket and audio when the call screen goes away.
  const uuid = call?.uuid
  useEffect(() => () => closeLink(link, uuid), [uuid])

  /** Connects the call socket and the audio for an ONGOING call. */
  const joinCall = async (callUuid: string, session: ApiRealtimeSession, mic: MediaStreamTrack) => {
    const audio = new Audio()
    audio.autoplay = true
    const socket = connectSignaling(session.callToken, session.signalingPath)
    link.current = { uuid: callUuid, socket, media: null, mic, audio }

    // `call_state` also reaches the agent socket, which handles it.
    socket.on('consent_recorded', ({ decision }: { decision: 'GIVEN' | 'DECLINED' }) => {
      update(callUuid, (c) => ({ ...c, consent: decision === 'GIVEN' ? 'agreed' : 'declined' }))
      void refreshTimeline(callUuid)
    })
    socket.on('recording_state', (r: { active: boolean; startedAt?: string }) =>
      update(callUuid, (c) => ({ ...c, recordingSince: r.active && r.startedAt ? Date.parse(r.startedAt) : undefined })),
    )
    socket.on('card_blocked', () => update(callUuid, (c) => ({ ...c, actionCardPushed: true })))
    socket.on('ticket_created', ({ ticketNumber }: { ticketNumber: string }) =>
      update(callUuid, (c) => (c.ticketIds.includes(ticketNumber) ? c : { ...c, ticketIds: [...c.ticketIds, ticketNumber] })),
    )
    socket.on('peer_connection', (p: { role: string; media: string }) => {
      if (p.role === 'CALLER') update(callUuid, (c) => ({ ...c, mediaConnected: p.media === 'CONNECTED' }))
    })
    socket.on('server_shutdown', () => notify('Server dimulai ulang · menyambung kembali…'))

    await new Promise<void>((resolve, reject) => {
      socket.once('connect', () => resolve())
      socket.once('connect_error', reject)
    })

    try {
      const media = await startMedia(socket, session.iceServers, mic, (stream) => {
        audio.srcObject = stream
        void audio.play().catch(() => notify('Klik di mana saja untuk mengaktifkan audio nasabah'))
        update(callUuid, (c) => ({ ...c, mediaConnected: true }))
      })
      if (link.current?.uuid === callUuid) link.current.media = media
      else media.close()
    } catch (error) {
      // Signaling acks reject with a plain Error (code + message from the server).
      notify(`Audio gagal tersambung: ${error instanceof Error && error.message ? error.message : errorMessage(error)}`)
    }
  }

  const getMic = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    return stream.getAudioTracks()[0]
  }

  // After a page reload during a call: rejoin the agent's ONGOING call.
  const resumed = useRef(false)
  const resume = useEffectEvent(async () => {
    if (resumed.current || state.call) return
    resumed.current = true
    try {
      const page = await listCalls({ status: 'ONGOING', pageSize: 100 })
      const ongoing = page.items.find((c) => c.agentId === staff.id)
      if (!ongoing) return
      const { call: fresh, session } = await createCallSession(ongoing.uuid)
      dispatch({
        type: 'ring',
        incoming: { call: fresh, context: null, priority: false, customer: null, ringExpiresAt: new Date().toISOString() },
      })
      const mic = await getMic()
      await joinCall(fresh.uuid, session, mic)
      void refreshTimeline(fresh.uuid)
      if (fresh.verificationStatus === 'LOGGED_IN' || fresh.verificationStatus === 'VERIFIED') void loadCallerData(fresh.uuid, undefined)
      notify('Panggilan yang sedang berjalan disambungkan kembali')
    } catch (error) {
      fail('Gagal menyambung kembali panggilan', error)
    }
  })
  useEffect(() => {
    if (state.connected && state.availability === 'BUSY') void resume()
  }, [state.connected, state.availability])

  // agent_notes autosave while the call screen is open.
  const notes = call?.notes ?? ''
  useEffect(() => {
    if (!uuid) return
    if (savedNotes.current?.uuid !== uuid) {
      // First sight of this call: its notes are what the backend already has.
      savedNotes.current = { uuid, notes }
      return
    }
    if (notes === savedNotes.current.notes) return
    const timer = setTimeout(() => {
      saveCallNotes(uuid, notes)
        .then(() => {
          savedNotes.current = { uuid, notes }
          dispatch({ type: 'update', uuid, update: (c) => ({ ...c, notesSavedAt: Date.now() }) })
        })
        .catch(() => undefined)
    }, NOTES_AUTOSAVE_MS)
    return () => clearTimeout(timer)
  }, [uuid, notes])

  const actions = {
    setStatus: async (status: AgentStatus) => {
      try {
        const me = await setMyAvailability(status === 'available' ? 'AVAILABLE' : status === 'away' ? 'AWAY' : 'OFFLINE')
        if (me.agent) dispatch({ type: 'agentState', availability: me.agent.availability, since: Date.parse(me.agent.statusChangedAt) })
      } catch (error) {
        fail('Gagal mengubah status', error)
      }
    },

    answer: async () => {
      if (!call || call.phase !== 'ringing') return
      let mic: MediaStreamTrack
      try {
        mic = await getMic()
      } catch {
        notify('Izinkan akses mikrofon untuk menjawab panggilan.')
        return
      }
      try {
        const answered = await answerCall(call.uuid)
        update(call.uuid, (c) => ({ ...c, phase: 'active', answeredAt: answered.answeredAt ? Date.parse(answered.answeredAt) : Date.now() }))
        await joinCall(call.uuid, answered.session, mic)
        void refreshTimeline(call.uuid)
        if (call.verified) void loadCallerData(call.uuid, call.caller.cif)
      } catch (error) {
        mic.stop()
        fail('Gagal menjawab panggilan', error)
      }
    },

    reject: async () => {
      if (!call || call.phase !== 'ringing') return
      try {
        await rejectCall(call.uuid)
        dispatch({ type: 'clear', uuid: call.uuid })
      } catch (error) {
        fail('Gagal menolak panggilan', error)
      }
    },

    toggleMute: () => {
      if (!call) return
      const muted = !call.muted
      link.current?.media?.setMicEnabled(!muted && !call.onHold)
      update(call.uuid, (c) => ({ ...c, muted }))
    },

    /** Hold is local: the agent's microphone and the caller's audio are paused. */
    toggleHold: () => {
      if (!call) return
      const onHold = !call.onHold
      link.current?.media?.setMicEnabled(!onHold && !call.muted)
      if (link.current) link.current.audio.muted = onHold
      update(call.uuid, (c) => ({ ...c, onHold }))
    },

    end: async () => {
      if (!call || call.phase !== 'active') return
      try {
        const ended = await endCall(call.uuid, call.notes.trim() || undefined)
        stopMedia(link.current)
        savedNotes.current = { uuid: call.uuid, notes: call.notes }
        update(call.uuid, (c) => ({
          ...c,
          phase: 'wrapUp',
          endedAt: ended.endedAt ? Date.parse(ended.endedAt) : Date.now(),
          muted: false,
          onHold: false,
          mediaConnected: false,
          notesSavedAt: c.notes ? Date.now() : c.notesSavedAt,
        }))
        void refreshTimeline(call.uuid)
        onDataChanged()
      } catch (error) {
        fail('Gagal mengakhiri panggilan', error)
      }
    },

    /** "Ready now": AVAILABLE before the wrap-up buffer runs out. */
    finishWrapUp: async () => {
      if (!call || call.phase !== 'wrapUp') return
      try {
        if (state.availability === 'WRAP_UP') {
          const me = await setMyAvailability('AVAILABLE')
          if (me.agent) dispatch({ type: 'agentState', availability: me.agent.availability, since: Date.parse(me.agent.statusChangedAt) })
        }
      } catch (error) {
        fail('Gagal kembali AVAILABLE', error)
      }
      dispatch({ type: 'clear', uuid: call.uuid })
    },

    verify: async (answers: GuestAnswers) => {
      if (!call || call.verified) return
      const birthDate = toIsoDate(answers.birthDate)
      if (!birthDate) {
        notify('Tanggal lahir harus DD/MM/YYYY')
        return
      }
      try {
        const result = await verifyCaller(call.uuid, { phone: answers.phone.trim(), birthDate, motherMaidenName: answers.motherName.trim() })
        const used = MAX_VERIFY_ATTEMPTS - result.attemptsLeft
        update(call.uuid, (c) => {
          const attempts = [...c.attempts, { ok: result.match, reason: result.match ? undefined : 'Data tidak cocok' }]
          // Keep the dots in step with the backend's count.
          while (!result.match && attempts.length < used) attempts.unshift({ ok: false, reason: 'Data tidak cocok' })
          return { ...c, attempts, verified: result.match || result.verificationStatus === 'VERIFIED' }
        })
        void refreshTimeline(call.uuid)
        if (result.match) void loadCallerData(call.uuid, call.caller.cif)
      } catch (error) {
        fail('Verifikasi gagal diproses', error)
      }
    },

    /** Blocks a card on Core Banking; resolves true when the block went through. */
    block: async (cardId: string, reason: BlockReason, note: string) => {
      if (!call) return false
      const card = call.cards.find((c) => c.id === cardId)
      if (!card) return false
      let result: ApiCardBlocked
      try {
        result = await blockCard(call.uuid, Number(cardId), reason)
      } catch (error) {
        fail('Gagal memblokir kartu', error)
        return false
      }
      update(call.uuid, (c) => ({
        ...c,
        cards: c.cards.map((x) => (x.id === cardId ? { ...x, status: 'BLOCKED', blockRef: result.blockRef } : x)),
        lastBlock: { cardId, cardName: card.name, maskedNumber: card.maskedNumber, reason, ref: result.blockRef, at: Date.parse(result.blockedAt) },
        notes: note && !c.notes.includes(note) ? `${c.notes}${c.notes ? '\n' : ''}${note}` : c.notes,
      }))
      void refreshTimeline(call.uuid)
      return true
    },

    reportFraud: async (summary: string) => {
      if (!call) return false
      try {
        await reportFraudApi(call.uuid, summary)
        update(call.uuid, (c) => ({ ...c, fraudReported: true }))
        void refreshTimeline(call.uuid)
        return true
      } catch (error) {
        fail('Gagal melaporkan fraud', error)
        return false
      }
    },

    setNotes: (text: string) => {
      if (call) update(call.uuid, (c) => ({ ...c, notes: text }))
    },

    saveNotes: async () => {
      if (!call) return false
      try {
        await saveCallNotes(call.uuid, call.notes)
        savedNotes.current = { uuid: call.uuid, notes: call.notes }
        update(call.uuid, (c) => ({ ...c, notesSavedAt: Date.now() }))
        return true
      } catch (error) {
        fail('Gagal menyimpan catatan', error)
        return false
      }
    },

    /** POST /api/tickets for this call (+ an internal note); resolves with the ticket number. */
    createTicket: async (ticket: NewTicket) => {
      if (!call) return null
      try {
        const created = await createTicketApi({
          callUuid: call.uuid,
          category: ticket.category,
          subject: ticket.subject.trim(),
          description: ticket.publicNote.trim() || ticket.subject.trim(),
        })
        if (ticket.internalNote.trim()) {
          await addTicketNote(created.ticketNumber, ticket.internalNote.trim(), false).catch((e) => fail('Catatan internal gagal disimpan', e))
        }
        update(call.uuid, (c) =>
          c.ticketIds.includes(created.ticketNumber) ? c : { ...c, ticketIds: [...c.ticketIds, created.ticketNumber] },
        )
        void refreshTimeline(call.uuid)
        onDataChanged()
        return created.ticketNumber
      } catch (error) {
        fail('Gagal membuat Mini-Ticket', error)
        return null
      }
    },
  }

  return {
    state: { ...state, status: statusOf(state.availability) },
    actions,
  }
}

export type ConsoleActions = ReturnType<typeof useAgentConsole>['actions']
