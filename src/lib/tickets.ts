import type { CallCategory, TicketCategory } from '../types'

/** Default Mini-Ticket category for a call reason (same as the backend's categoryForCallReason). */
export const TICKET_CATEGORY_FOR: Record<CallCategory, TicketCategory> = {
  BLOCK_CARD: 'CARD_REPLACEMENT',
  FRAUD_REPORT: 'FRAUD_INVESTIGATION',
  LOGIN_ISSUE: 'LOGIN_ISSUE',
  GENERAL: 'GENERAL',
}
