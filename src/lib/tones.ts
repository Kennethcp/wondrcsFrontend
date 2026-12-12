import type { PillTone } from '../components/atoms'
import type { CallCategory, CallerMode, TicketStatus } from '../types'

export const CATEGORY_TONE: Record<CallCategory, PillTone> = {
  BLOCK_CARD: 'dark',
  FRAUD_REPORT: 'red',
  LOGIN_ISSUE: 'teal',
  GENERAL: 'gray',
  CARD_REPLACEMENT: 'purple',
}

export const MODE_TONE: Record<CallerMode, PillTone> = {
  AUTHENTICATED: 'mint',
  GUEST: 'purple',
}

export const TICKET_STATUS: Record<TicketStatus, { label: string; tone: PillTone }> = {
  CREATED: { label: 'Dibuat', tone: 'soft' },
  IN_PROGRESS: { label: 'Diproses', tone: 'lime' },
  WAITING_CUSTOMER: { label: 'Butuh konfirmasi', tone: 'orange' },
  COMPLETED: { label: 'Selesai', tone: 'mint' },
  CANCELLED: { label: 'Dibatalkan', tone: 'gray' },
}
