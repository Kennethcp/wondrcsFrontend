import { useEffect, useState } from 'react'

const TICK_MS = 250

/**
 * Simulated playback clock for a recording (position in seconds, play/pause,
 * speed, seek). Swap for an <audio> element once the SFU recording URL exists.
 * Remount (key) per recording to start from 0.
 */
export function usePlayback(durationSeconds: number) {
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      setPosition((p) => {
        const next = p + (TICK_MS / 1000) * speed
        if (next >= durationSeconds) {
          setPlaying(false)
          return durationSeconds
        }
        return next
      })
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [playing, speed, durationSeconds])

  return {
    position,
    playing,
    speed,
    setSpeed,
    toggle: () => {
      if (!playing && position >= durationSeconds) setPosition(0)
      setPlaying(!playing)
    },
    seek: (seconds: number) => setPosition(Math.min(durationSeconds, Math.max(0, seconds))),
  }
}
