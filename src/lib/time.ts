const pad = (n: number) => String(n).padStart(2, '0')

/** Seconds as "mm:ss", or "h:mm:ss" from one hour. */
export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const mmss = `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
  return h > 0 ? `${h}:${mmss}` : mmss
}

/** "HH:MM:SS" wall-clock time. */
export function timeOfDay(ms: number) {
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** "HH:MM" wall-clock time. */
export function hourMinute(ms: number) {
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** "11 Des 2026" */
export function shortDate(ms: number) {
  const d = new Date(ms)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** "Hari ini", "Kemarin" or a short date. */
export function dayLabel(ms: number, now: number) {
  const day = (t: number) => new Date(t).setHours(0, 0, 0, 0)
  const diff = Math.round((day(now) - day(ms)) / 86_400_000)
  if (diff === 0) return 'Hari ini'
  if (diff === 1) return 'Kemarin'
  return shortDate(ms)
}

/** "20261211" */
export function compactDate(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

export function isSameDay(a: number, b: number) {
  return new Date(a).toDateString() === new Date(b).toDateString()
}

/** Whole seconds from `from` to `now` (never negative). */
export function secondsSince(from: number, now: number) {
  return Math.max(0, Math.floor((now - from) / 1000))
}

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

/** "Kamis, 11 Des 2026" */
export function longDate(ms: number) {
  return `${DAYS[new Date(ms).getDay()]}, ${shortDate(ms)}`
}

/** "11 Des" */
export function dayMonth(ms: number) {
  const d = new Date(ms)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** Monday 00:00 of the week containing `ms`. */
export function startOfWeek(ms: number) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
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

/** "Des" — the month `monthsBack` months before the one containing `ms`. */
export function monthShort(ms: number, monthsBack = 0) {
  const d = new Date(ms)
  return MONTHS[(((d.getMonth() - monthsBack) % 12) + 12) % 12]
}

/** "14/04/1990" or "14041990" → "1990-04-14" (the verify endpoint wants ISO dates). Null when not a real date. */
export function toIsoDate(input: string) {
  const d = input.replace(/\D/g, '')
  if (d.length !== 8) return null
  const [day, month, year] = [Number(d.slice(0, 2)), Number(d.slice(2, 4)), Number(d.slice(4))]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}`
}
