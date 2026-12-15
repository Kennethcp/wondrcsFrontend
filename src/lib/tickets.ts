import type { CallCategory, TicketCategory } from '../types'

/** Default Mini-Ticket category for a call category. */
export const TICKET_CATEGORY_FOR: Record<CallCategory, TicketCategory> = {
  BLOCK_CARD: 'CARD_REPLACEMENT',
  FRAUD_REPORT: 'FRAUD_INVESTIGATION',
  LOGIN_ISSUE: 'LOGIN_ISSUE',
  GENERAL: 'GENERAL',
  CARD_REPLACEMENT: 'CARD_REPLACEMENT',
}
