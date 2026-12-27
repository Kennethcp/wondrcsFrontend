import type { CallCategory, Ticket, TicketCategory, TicketStatus } from '../types'

/** Default Mini-Ticket category for a call category. */
export const TICKET_CATEGORY_FOR: Record<CallCategory, TicketCategory> = {
  BLOCK_CARD: 'CARD_REPLACEMENT',
  FRAUD_REPORT: 'FRAUD_INVESTIGATION',
  LOGIN_ISSUE: 'LOGIN_ISSUE',
  FAILED_TRANSACTION: 'TRANSACTION_DISPUTE',
  GENERAL: 'GENERAL',
  CARD_REPLACEMENT: 'CARD_REPLACEMENT',
}

/** Whether the ticket can still be followed up. */
export function isOpenTicket(ticket: Pick<Ticket, 'status'>) {
  return ticket.status !== 'COMPLETED' && ticket.status !== 'CANCELLED'
}


/** "all" is every ticket of every agent; the others only hold the signed-in agent's tickets. */
export type TicketFilter = 'all' | 'open' | TicketStatus

/** What the agent console loads; "mine" is the agent's tickets in any status. */
export type TicketScope = TicketFilter | 'mine'

export function ticketFilterStatuses(filter: TicketScope): TicketStatus[] | undefined {
  if (filter === 'all' || filter === 'mine') return undefined
  if (filter === 'open') return ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER']
  return [filter]
}

/** Fields shared by the staff ticket list and the richer dashboard ticket response. */
export function ticketFields(ticket: {
  ticketNumber: string
  category: Ticket['category']
  status: Ticket['status']
  subject: string
  customer: { fullName: string } | null
  callUuid: string | null
  createdAt: string
  resolutionNotes?: string | null
}) {
  return {
    id: ticket.ticketNumber,
    category: ticket.category,
    status: ticket.status,
    subject: ticket.subject,
    customer: ticket.customer?.fullName ?? 'Tamu',
    callUuid: ticket.callUuid ?? '',
    createdAt: Date.parse(ticket.createdAt),
    resolutionNotes: ticket.resolutionNotes ?? undefined,
  }
}
