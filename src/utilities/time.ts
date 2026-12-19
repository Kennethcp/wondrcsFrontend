import { padTwoDigits } from './format'

/** Seconds as "mm:ss", or "h:mm:ss" from one hour. */
export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const mmss = `${padTwoDigits(Math.floor((s % 3600) / 60))}:${padTwoDigits(s % 60)}`
  return h > 0 ? `${h}:${mmss}` : mmss
}

/** "HH:MM:SS" wall-clock time. */
export function timeOfDay(ms: number) {
  const d = new Date(ms)
  return `${padTwoDigits(d.getHours())}:${padTwoDigits(d.getMinutes())}:${padTwoDigits(d.getSeconds())}`
}

/** "HH:MM" wall-clock time. */
export function hourMinute(ms: number) {
  const d = new Date(ms)
  return `${padTwoDigits(d.getHours())}:${padTwoDigits(d.getMinutes())}`
}

/** Whole seconds from `from` to `now` (never negative). */
export function secondsSince(from: number, now: number) {
  return Math.max(0, Math.floor((now - from) / 1000))
}

/** A duration as "2h 4j", "3j 20m" or "40m" (h = hari, j = jam, m = menit). */
export function formatSpan(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(Math.abs(ms) / 60_000))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return hours ? `${days}h ${hours}j` : `${days}h`
  if (hours > 0) return minutes ? `${hours}j ${minutes}m` : `${hours}j`
  return `${minutes}m`
}
