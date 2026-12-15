import { useEffect, useState } from 'react'
import { getTurnCredentials } from '../api/endpoints'
import { errorMessage } from '../api/http'
import { useResource } from './useResource'

export type ReadinessCheck = { label: string; state: 'done' | 'todo' | 'denied' }

type MicState = { permission: PermissionState | 'unknown'; device?: string }

/** Real "Kesiapan perangkat" checks: microphone permission, signaling socket, TURN credentials. */
export function useReadiness(connected: boolean) {
  const [mic, setMic] = useState<MicState>({ permission: 'unknown' })

  // Follow the browser's microphone permission (Permissions API; not in every browser).
  useEffect(() => {
    let status: PermissionStatus | null = null
    let cancelled = false
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((s) => {
        if (cancelled) return
        status = s
        const sync = () => setMic((m) => ({ ...m, permission: s.state }))
        sync()
        s.onchange = sync
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (status) status.onchange = null
    }
  }, [])

  // Short-lived TURN credentials prove the media relay is reachable for this account.
  const turn = useResource('turn-credentials', (signal) => getTurnCredentials(signal), { pollMs: 10 * 60_000 })

  /** Opens the microphone once to check it (and learn the device name); resolves the device label or null. */
  const testMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const device = stream.getAudioTracks()[0]?.label || 'mikrofon bawaan'
      stream.getTracks().forEach((t) => t.stop())
      setMic({ permission: 'granted', device })
      return device
    } catch {
      setMic((m) => ({ ...m, permission: 'denied' }))
      return null
    }
  }

  const checks: ReadinessCheck[] = [
    mic.permission === 'granted'
      ? { label: mic.device ? `Mikrofon siap · ${mic.device}` : 'Akses mikrofon diizinkan', state: 'done' }
      : mic.permission === 'denied'
        ? { label: 'Akses mikrofon ditolak · izinkan di pengaturan browser', state: 'denied' }
        : { label: 'Mikrofon belum diizinkan · klik “Tes headset & audio”', state: 'todo' },
    connected
      ? { label: 'Server panggilan terhubung (Socket.IO)', state: 'done' }
      : { label: 'Menyambung ke server panggilan…', state: 'todo' },
    turn.data
      ? { label: `Server TURN siap · ${turn.data.iceServers.length} server ICE`, state: 'done' }
      : turn.error
        ? { label: `TURN gagal dimuat · ${errorMessage(turn.error)}`, state: 'denied' }
        : { label: 'Memeriksa server TURN…', state: 'todo' },
  ]

  return { checks, testMicrophone }
}
