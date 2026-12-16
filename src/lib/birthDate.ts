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
