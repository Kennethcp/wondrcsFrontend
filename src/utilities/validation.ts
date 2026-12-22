// Birth date typed as DD/MM/YYYY (guest verification).

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const MIN_YEAR = 1900

/**
 * Keeps digits only and puts the slashes in as the agent types: "14041990" → "14/04/1990".
 * A slash is added only before a following digit, so Backspace still works naturally.
 */
export function formatBirthDateInput(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length > 4) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
  if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return digits
}

export type BirthDateCheck =
  | { state: 'empty' | 'partial' }
  | { state: 'invalid'; message: string }
  | { state: 'valid'; readable: string }

/** Whether a DD/MM/YYYY value is a real, past date; `readable` reads it back ("14 April 1990"). */
export function checkBirthDate(value: string, now = new Date()): BirthDateCheck {
  if (!value) return { state: 'empty' }
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!match) return { state: 'partial' }

  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (month < 1 || month > 12) return { state: 'invalid', message: 'Bulan harus 01–12.' }
  const daysInMonth = new Date(year, month, 0).getDate()
  if (day < 1 || day > daysInMonth) return { state: 'invalid', message: `Tanggal harus 01–${daysInMonth} untuk bulan ini.` }
  if (year < MIN_YEAR) return { state: 'invalid', message: `Tahun harus ${MIN_YEAR} atau setelahnya.` }
  if (new Date(year, month - 1, day) > now) return { state: 'invalid', message: 'Tanggal lahir tidak boleh di masa depan.' }

  return { state: 'valid', readable: `${day} ${MONTHS[month - 1]} ${year}` }
}

/** Limits follow the Staff, Call and Ticket API input schemas. */
export const MAX_TICKET_SUBJECT = 150
export const MAX_TICKET_TEXT = 1000
export const MAX_CALL_NOTES = 1000
export const MAX_FRAUD_SUMMARY = 500

/** Validate a trimmed value using the same required and maximum-length rules as the API. */
export function validateText(value: string, label: string, max: number, required = true): string | undefined {
  const size = value.trim().length
  if (required && size === 0) return `${label} wajib diisi.`
  if (size > max) return `${label} maksimal ${max} karakter.`
}

/** Staff profile email validation, without changing the submitted address. */
export function validateStaffEmail(value: string): string | undefined {
  return validateText(value, 'Email staf', 150) ?? (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Format email staf tidak valid.' : undefined)
}

/** Staff passwords cannot exceed the existing byte limit; creation requires at least eight characters. */
export function validateStaffPassword(value: string, required: boolean, minLength = 8): string | undefined {
  if (!value) return required ? 'Password wajib diisi.' : undefined
  if (value.length < minLength) return `Password minimal ${minLength} karakter.`
  if (new TextEncoder().encode(value).length > 72) return 'Password maksimal 72 byte.'
}
