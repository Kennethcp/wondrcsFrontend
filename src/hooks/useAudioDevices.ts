import { useCallback, useEffect, useRef, useState } from 'react'
import { createHoldMusicBuffer } from '../utilities/audio/holdMusic'

// Audio readiness for the Beranda: which mic/speaker the browser will use, whether
// the mic is allowed, the network, plus a short mic test and a speaker test tone.

export type MicPermission = 'granted' | 'denied' | 'prompt' | 'unknown'

export type AudioDevices = {
  supported: boolean
  permission: MicPermission
  /** Label of the mic the browser uses by default; null when none is plugged in. Empty until the mic is allowed. */
  mic: string | null
  /** Label of the default speaker; null when the browser does not list outputs (Firefox, Safari). */
  speaker: string | null
  micCount: number
  online: boolean
}

const MIC_TEST_MS = 5000

const supported = () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.enumerateDevices)

/** "Default - Headset (Jabra)" → "Headset (Jabra)". */
const cleanLabel = (label: string) => label.replace(/^(Default|Communications)\s*-\s*/i, '').trim()

/** The device the browser picks: the "default" entry when listed, else the first one. */
function pick(devices: MediaDeviceInfo[]) {
  const device = devices.find((d) => d.deviceId === 'default') ?? devices[0]
  return device ? cleanLabel(device.label) : null
}

async function readPermission(): Promise<MicPermission> {
  try {
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName })
    return status.state
  } catch {
    return 'unknown'
  }
}

export function useAudioDevices() {
  const [devices, setDevices] = useState<AudioDevices>({
    supported: supported(),
    permission: 'unknown',
    mic: null,
    speaker: null,
    micCount: 0,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })

  const refresh = useCallback(async () => {
    if (!supported()) return
    const [list, permission] = await Promise.all([navigator.mediaDevices.enumerateDevices(), readPermission()])
    const inputs = list.filter((d) => d.kind === 'audioinput')
    const outputs = list.filter((d) => d.kind === 'audiooutput')
    setDevices((prev) => ({
      ...prev,
      // A listed mic with a label means access was granted, even where the Permissions API is missing.
      permission: permission === 'unknown' && inputs.some((d) => d.label) ? 'granted' : permission,
      mic: inputs.length ? pick(inputs) : null,
      speaker: outputs.length ? pick(outputs) : null,
      micCount: inputs.length,
    }))
  }, [])

  useEffect(() => {
    if (!supported()) return
    const onChange = () => void refresh()
    queueMicrotask(onChange)
    const onOnline = () => setDevices((prev) => ({ ...prev, online: navigator.onLine }))
    navigator.mediaDevices.addEventListener('devicechange', onChange)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOnline)

    // Re-read when the mic is allowed or blocked from the browser's site settings.
    let status: PermissionStatus | null = null
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((s) => {
        status = s
        s.addEventListener('change', onChange)
      })
      .catch(() => undefined)

    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', onChange)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOnline)
      status?.removeEventListener('change', onChange)
    }
  }, [refresh])

  return { devices, refresh }
}

/** Listens to the mic for a few seconds and reports its level (0–100, same scale as the call meters). */
export function useMicTest(onDone?: () => void) {
  const [testing, setTesting] = useState(false)
  const [level, setLevel] = useState(0)
  const [peak, setPeak] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => () => stopRef.current?.(), [])

  const start = useCallback(async () => {
    if (stopRef.current) return
    setError(null)
    setPeak(0)
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ''
      setError(
        name === 'NotAllowedError'
          ? 'Akses mikrofon ditolak. Izinkan mikrofon di pengaturan situs browser.'
          : name === 'NotFoundError'
            ? 'Tidak ada mikrofon yang terdeteksi.'
            : 'Mikrofon tidak dapat dibuka. Pastikan tidak sedang dipakai aplikasi lain.',
      )
      onDone?.()
      return
    }

    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 256
    context.createMediaStreamSource(stream).connect(analyser)
    const buffer = new Uint8Array(analyser.frequencyBinCount)
    let smoothed = 0

    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(buffer)
      let max = 0
      for (const sample of buffer) max = Math.max(max, Math.abs(sample - 128) / 128)
      smoothed = Math.max(Math.min(100, Math.round(max * 220)), Math.floor(smoothed * 0.8))
      setLevel(smoothed)
      setPeak((p) => Math.max(p, smoothed))
    }, 60)

    const stop = () => {
      window.clearInterval(timer)
      window.clearTimeout(timeout)
      stream.getTracks().forEach((t) => t.stop())
      void context.close().catch(() => undefined)
      stopRef.current = null
      setTesting(false)
      setLevel(0)
      onDone?.()
    }
    const timeout = window.setTimeout(stop, MIC_TEST_MS)
    stopRef.current = stop
    setTesting(true)
  }, [onDone])

  return { testing, level, peak, error, start, stop: () => stopRef.current?.() }
}

/**
 * Plays the hold melody once on the default speaker: the same sound the customer hears on "Tahan".
 * `done` resolves when it ends or is stopped.
 */
export function playHoldMusicOnce(onLevel: (level: number) => void): { done: Promise<void>; stop: () => void } {
  const context = new AudioContext()
  const source = context.createBufferSource()
  source.buffer = createHoldMusicBuffer(context)
  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  source.connect(analyser)
  analyser.connect(context.destination)
  const samples = new Uint8Array(analyser.fftSize)
  let timer: number | undefined

  let started = false
  let finished = false
  let finish = () => {}
  const done = new Promise<void>((resolve) => {
    finish = () => {
      if (finished) return
      finished = true
      window.clearInterval(timer)
      onLevel(0)
      void context.close().catch(() => undefined)
      resolve()
    }
  })
  source.onended = finish
  void context
    .resume()
    .then(() => {
      if (finished) return
      source.start()
      started = true
      timer = window.setInterval(() => {
        analyser.getByteTimeDomainData(samples)
        let peak = 0
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample - 128))
        onLevel(Math.min(100, Math.round((peak / 128) * 220)))
      }, 60)
    })
    .catch(finish)
  return {
    done,
    stop: () => {
      if (started && !finished) source.stop()
      else finish()
    },
  }
}
