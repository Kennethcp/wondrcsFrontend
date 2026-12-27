import type { ReactNode } from 'react'
import type { Ticket } from '../../../types'
import { Card } from '../../atoms'
import { TicketListItem } from '../../molecules'

function ownerOf(ticket: Ticket, staffId: number) {
  if (!ticket.assignedTo) return 'Belum ditugaskan'
  return ticket.assignedTo.id === staffId ? 'Anda' : ticket.assignedTo.fullName
}

export function TicketList({
  tickets,
  ownersFor,
  selectedId,
  onSelect,
  loading = false,
  footer,
}: {
  tickets: Ticket[]
  /** The signed-in agent's id: shows who each ticket is assigned to. */
  ownersFor?: number
  selectedId: string | null
  onSelect: (id: string) => void
  /** Another page is loading: this one stays visible, dimmed. */
  loading?: boolean
  footer?: ReactNode
}) {
  return (
    <Card className="gap-3 p-4" labelledBy="ticket-list-title">
      <h2 id="ticket-list-title" className="sr-only">
        Daftar tiket
      </h2>
      {tickets.length === 0 ? (
        <p className="px-2 py-8 text-center text-sm text-ink-soft">Tidak ada tiket di filter ini.</p>
      ) : (
        <ul aria-busy={loading} inert={loading} className={`flex flex-col gap-2 transition-opacity ${loading ? 'opacity-50' : ''}`}>
          {tickets.map((t) => (
            <TicketListItem key={t.id} ticket={t} owner={ownersFor === undefined ? undefined : ownerOf(t, ownersFor)} active={selectedId === t.id} onSelect={() => onSelect(t.id)} />
          ))}
        </ul>
      )}
      {footer}
    </Card>
  )
}
