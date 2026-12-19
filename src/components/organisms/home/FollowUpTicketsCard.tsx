import type { Ticket } from '../../../types'
import { Button, Card, Heading, Pill } from '../../atoms'
import { TicketItem } from '../../molecules'

export function FollowUpTicketsCard({ tickets, loading = false, onOpenTickets }: { tickets: Ticket[]; loading?: boolean; onOpenTickets: () => void }) {
  return (
    <Card className="h-full gap-3" labelledBy="home-tickets">
      <div className="flex items-center justify-between gap-2 pb-2">
        <Heading id="home-tickets">Tiket follow-up saya</Heading>
        <Pill tone="brand">{loading ? '…' : tickets.length}</Pill>
      </div>
      {loading && <p role="status" className="text-sm text-ink-soft">Memuat tiket follow-up…</p>}
      <ul className="flex flex-col gap-3" aria-busy={loading}>
        {tickets.slice(0, 3).map((ticket) => (
          <TicketItem key={ticket.id} ticket={ticket} />
        ))}
      </ul>
      <Button variant="outline" onClick={onOpenTickets} className="mt-auto w-full">
        Buka semua tiket
      </Button>
    </Card>
  )
}
