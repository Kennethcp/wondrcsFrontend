import type { PillTone } from '../components/atoms'
import type { ApiTicketEventType, ApiTicketPriority } from '../api/types'
import type { CallCategory, CallRecord, CallerMode, TicketStatus, TimelineTone } from '../types'

export const CATEGORY_TONE: Record<CallCategory, PillTone> = {
  CARD_REPLACEMENT: 'orange',
  BLOCK_CARD: 'dark',
  FRAUD_REPORT: 'red',
  LOGIN_ISSUE: 'teal',
  FAILED_TRANSACTION: 'purple',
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

export const TICKET_PRIORITY_TONE: Record<ApiTicketPriority, PillTone> = {
  LOW: 'gray',
  MEDIUM: 'soft',
  HIGH: 'orange',
  URGENT: 'red',
}

/** Note colours follow the notes themselves: teal is public, purple internal. */
export const TICKET_EVENT_TONE: Record<ApiTicketEventType, TimelineTone> = {
  CREATED: 'blue',
  ASSIGNED: 'olive',
  STATUS_CHANGED: 'orange',
  PUBLIC_UPDATE: 'teal',
  INTERNAL_NOTE: 'purple',
  CUSTOMER_REPLY: 'teal',
}

/** Blue: information. Orange: waiting or interrupted. Teal: connected or verified. Purple: recording and tickets. Red: failed or a security action. Olive: finished. */
const CALL_EVENT_TONE: Partial<Record<string, TimelineTone>> = {
  CREATED: 'blue',
  LOCATION_SHARED: 'blue',
  TRANSACTIONS_VIEWED: 'blue',
  RINGING: 'orange',
  HOLD_STARTED: 'orange',
  MEDIA_DISCONNECTED: 'orange',
  SIGNALING_DISCONNECTED: 'orange',
  RECONNECTED: 'orange',
  RECORDING_CONSENT_DECLINED: 'orange',
  ANSWERED: 'teal',
  VERIFIED: 'teal',
  TRANSACTIONS_CONFIRMED: 'teal',
  HOLD_ENDED: 'teal',
  MEDIA_CONNECTED: 'teal',
  MEDIA_RECONNECTED: 'teal',
  SIGNALING_RECONNECTED: 'teal',
  RECORDING_CONSENT_GIVEN: 'purple',
  RECORDING_STARTED: 'purple',
  RECORDING_STOPPED: 'purple',
  TICKET_CREATED: 'purple',
  REJECTED: 'red',
  RING_TIMEOUT: 'red',
  MISSED: 'red',
  FAILED: 'red',
  VERIFICATION_FAILED: 'red',
  CARD_BLOCKED: 'red',
  FRAUD_REPORTED: 'red',
  ENDED: 'olive',
}

/** Timeline colour of a call event; cancelled and unknown events stay grey. */
export const callEventTone = (code: string): TimelineTone => CALL_EVENT_TONE[code] ?? 'gray'
