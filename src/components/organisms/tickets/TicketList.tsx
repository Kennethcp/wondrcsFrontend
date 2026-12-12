import type { Ticket } from '../../../types'
import { Card } from '../../atoms'
import { TicketListItem } from '../../molecules'

export function TicketList({
  tickets,
  selectedId,
  onSelect,
}: {
  tickets: Ticket[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  return (
    <Card className="gap-3 p-4" labelledBy="ticket-list-title">
      <h2 id="ticket-list-title" className="sr-only">
        Daftar tiket
      </h2>
      {tickets.length === 0 ? (
        <p className="px-2 py-8 text-center text-sm text-ink-soft">Tidak ada tiket di filter ini.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tickets.map((t) => (
            <TicketListItem key={t.id} ticket={t} active={selectedId === t.id} onSelect={() => onSelect(t.id)} />
          ))}
        </ul>
      )}
    </Card>
  )
}
