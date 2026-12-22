import { categoryLabel } from '../../utilities/labels'
import { isOpenTicket } from '../../utilities/tickets'
import { TICKET_STATUS } from '../../utilities/tones'
import type { Ticket } from '../../types'
import { Pill } from '../atoms'

/**
 * Compact ticket summary.
 * `stacked`: ID + status, then "category · customer" (Beranda).
 * `inline`: ID and category on the left, status on the right (Panggilan aktif).
 */
export function TicketItem({ ticket, layout = 'stacked' }: { ticket: Ticket; layout?: 'stacked' | 'inline' }) {
  const isOpen = isOpenTicket(ticket)
  const status = ticket.sla && isOpen && layout === 'stacked' ? { label: ticket.sla, tone: 'red' as const } : TICKET_STATUS[ticket.status]

  if (layout === 'inline') {
    return (
      <li className="flex items-start justify-between gap-2 rounded-[14px] bg-surface px-3.5 py-3">
        <div className="min-w-0">
          <p className="text-sm leading-5 font-bold">{ticket.id}</p>
          <p className="mt-1 truncate text-xs leading-4.5 text-ink-soft">{categoryLabel(ticket.category)}</p>
        </div>
        <Pill tone={status.tone}>{status.label}</Pill>
      </li>
    )
  }
  return (
    <li className="flex flex-col gap-1 rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm leading-5 font-bold">{ticket.id}</span>
        <Pill tone={status.tone}>{status.label}</Pill>
      </div>
      <p className="truncate text-xs leading-4 text-ink-soft">
        {categoryLabel(ticket.category)} · {ticket.customer}
      </p>
    </li>
  )
}
