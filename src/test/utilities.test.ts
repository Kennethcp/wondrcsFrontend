import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { compactDate, dayLabel, toIsoDate } from '../utilities/date'
import { initialsOf } from '../utilities/people'
import { timeline } from '../utilities/api/staffApi'
import { isOpenTicket } from '../utilities/tickets'
import { formatClock, secondsSince } from '../utilities/time'
import { checkBirthDate } from '../utilities/validation'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 19, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

it('mempertahankan kedua cara menampilkan inisial nama', () => {
  expect(initialsOf('Rina Ayu Prameswari')).toBe('RP')
  expect(initialsOf('Rina Ayu Prameswari', 'first-two')).toBe('RA')
  expect(initialsOf('Rina')).toBe('RI')
  expect(initialsOf('Rina', 'first-two')).toBe('R')
})

it('menggunakan aturan tiket terbuka yang sama untuk semua status', () => {
  expect(isOpenTicket({ status: 'CREATED' })).toBe(true)
  expect(isOpenTicket({ status: 'IN_PROGRESS' })).toBe(true)
  expect(isOpenTicket({ status: 'WAITING_CUSTOMER' })).toBe(true)
  expect(isOpenTicket({ status: 'COMPLETED' })).toBe(false)
  expect(isOpenTicket({ status: 'CANCELLED' })).toBe(false)
})

it('mempertahankan format dan perhitungan durasi panggilan', () => {
  expect(secondsSince(1_000, 3_999)).toBe(2)
  expect(secondsSince(3_999, 1_000)).toBe(0)
  expect(formatClock(65)).toBe('01:05')
  expect(formatClock(3661)).toBe('1:01:01')
})

it('mempertahankan format tanggal dan validasi kalender', () => {
  expect(compactDate(Date.now())).toBe('20261219')
  expect(dayLabel(new Date(2026, 11, 18).getTime(), Date.now())).toBe('Kemarin')
  expect(toIsoDate('29/02/2024')).toBe('2024-02-29')
  expect(toIsoDate('29/02/2023')).toBeNull()
  expect(checkBirthDate('20/12/2026')).toMatchObject({ state: 'invalid' })
})

it('mewarnai titik timeline sesuai arti event dan memakai abu-abu untuk event yang tidak dikenal', () => {
  const toneOf = (type: string) => timeline({ type, detail: null, occurredAt: '2026-12-19T05:00:00.000Z' } as Parameters<typeof timeline>[0]).tone
  expect(['CREATED', 'RINGING', 'ANSWERED', 'RECORDING_STARTED', 'CARD_BLOCKED', 'ENDED', 'EVENT_BARU'].map(toneOf))
    .toEqual(['blue', 'orange', 'teal', 'purple', 'red', 'olive', 'gray'])
})
