import type { CallCategory, Ticket, TicketCategory, TicketStatus } from '../types'

/** Default Mini-Ticket category for a call category. */
export const TICKET_CATEGORY_FOR: Record<CallCategory, TicketCategory> = {
  BLOCK_CARD: 'CARD_REPLACEMENT',
  FRAUD_REPORT: 'FRAUD_INVESTIGATION',
  LOGIN_ISSUE: 'LOGIN_ISSUE',
  GENERAL: 'GENERAL',
  CARD_REPLACEMENT: 'CARD_REPLACEMENT',
}

/** Whether the ticket can still be followed up. */
export function isOpenTicket(ticket: Pick<Ticket, 'status'>) {
  return ticket.status !== 'COMPLETED' && ticket.status !== 'CANCELLED'
}


export type TicketFilter = 'all' | 'open' | TicketStatus

export function ticketFilterStatuses(filter: TicketFilter): TicketStatus[] | undefined {
  if (filter === 'all') return undefined
  if (filter === 'open') return ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER']
  return [filter]
}
