import type { PersonTone, TeamAgent } from '../types'

const TONES: PersonTone[] = ['teal', 'mint', 'orange', 'lime', 'purple']

/** Default: first and last words. Agent views use the first two words. */
export function initialsOf(name: string, style: 'first-last' | 'first-two' = 'first-last') {
  if (style === 'first-two') {
    return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  }
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts.at(-1)![0] : (parts[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

/** A stable avatar colour per staff id. */
export function toneFor(id: number | string): PersonTone {
  const n = typeof id === 'number' ? id : [...id].reduce((s, c) => s + c.charCodeAt(0), 0)
  return TONES[Math.abs(n) % TONES.length]
}

export function person(id: number | string, name: string, code?: string): TeamAgent {
  return { id: String(id), name, initials: initialsOf(name), tone: toneFor(id), code }
}

/** "081234567890" → "0812 •••• 7890" */
export function maskPhone(phone: string | null | undefined) {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 8) return phone
  return `${digits.slice(0, 4)} •••• ${digits.slice(-4)}`
}

/** "CIF-00123456" → "CIF •••• 3456" */
export function maskCif(cif: string | null | undefined) {
  if (!cif) return null
  return `CIF •••• ${cif.replace(/\W/g, '').slice(-4)}`
}
