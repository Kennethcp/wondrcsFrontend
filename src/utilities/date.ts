import { padTwoDigits } from './format'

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
  return `${d.getFullYear()}${padTwoDigits(d.getMonth() + 1)}${padTwoDigits(d.getDate())}`
}

export function isSameDay(a: number, b: number) {
  return new Date(a).toDateString() === new Date(b).toDateString()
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

/** "Des" — the month `monthsBack` months before the one containing `ms`. */
export function monthShort(ms: number, monthsBack = 0) {
  const d = new Date(ms)
  return MONTHS[(((d.getMonth() - monthsBack) % 12) + 12) % 12]
}

const WIB_MS = 7 * 3_600_000

/**
 * A backend instant as a browser-local time that reads the same as the clock in Jakarta, so the
 * helpers above show WIB in every time zone. For display only: it is not the original instant.
 */
export function wibClock(iso: string) {
  const d = new Date(Date.parse(iso) + WIB_MS)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()).getTime()
}

export function toIsoDate(input: string) {
  const d = input.replace(/\D/g, '')
  if (d.length !== 8) return null
  const [day, month, year] = [Number(d.slice(0, 2)), Number(d.slice(2, 4)), Number(d.slice(4))]
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${d.slice(4)}-${d.slice(2, 4)}-${d.slice(0, 2)}`
}
