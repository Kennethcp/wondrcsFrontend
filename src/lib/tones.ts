import type { PillTone } from '../components/atoms'
import type { CallCategory, CallRecord, CallerMode, TicketStatus } from '../types'

export const CATEGORY_TONE: Record<CallCategory, PillTone> = {
  CARD_REPLACEMENT: 'orange',
  BLOCK_CARD: 'dark',
  FRAUD_REPORT: 'red',
  LOGIN_ISSUE: 'teal',
  GENERAL: 'gray',
}

export const MODE_TONE: Record<CallerMode, PillTone> = {
  AUTHENTICATED: 'mint',
  GUEST: 'purple',
}

export const CALL_OUTCOME: Record<CallRecord['outcome'], { label: string; tone: PillTone }> = {
  COMPLETED: { label: 'Selesai', tone: 'good' },
  MISSED: { label: 'Terlewat', tone: 'orange' },
  FAILED: { label: 'Gagal', tone: 'red' },
  CANCELLED: { label: 'Dibatalkan', tone: 'gray' },
}

export const TICKET_STATUS: Record<TicketStatus, { label: string; tone: PillTone }> = {
  CREATED: { label: 'Dibuat', tone: 'soft' },
  IN_PROGRESS: { label: 'Diproses', tone: 'lime' },
  WAITING_CUSTOMER: { label: 'Butuh konfirmasi', tone: 'orange' },
  COMPLETED: { label: 'Selesai', tone: 'mint' },
  CANCELLED: { label: 'Dibatalkan', tone: 'gray' },
}
