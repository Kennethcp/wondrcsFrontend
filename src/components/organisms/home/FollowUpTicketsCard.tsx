import type { ReactNode } from 'react'
import type { Ticket } from '../../../types'
import { agentTicketPath } from '../../../utilities/routing/workspaceRoutes'
import { Button, Card, Heading, Pill } from '../../atoms'
import { LoadingSkeleton, TicketItem } from '../../molecules'

export function FollowUpTicketsCard({ tickets, loading = false, unavailable = false, notice, onOpenTickets }: { tickets: Ticket[]; loading?: boolean; unavailable?: boolean; notice?: ReactNode; onOpenTickets: () => void }) {
  return (
    <Card className="h-full gap-3" labelledBy="home-tickets">
      <div className="flex items-center justify-between gap-2 pb-2">
        <Heading id="home-tickets">Tiket follow-up saya</Heading>
        <Pill tone="brand">{loading ? '…' : unavailable ? '—' : tickets.length}</Pill>
      </div>
      {notice}
      {loading && <LoadingSkeleton message="Memuat tiket follow-up…" layout={tickets.length ? "compact" : "rows"} />}
      <ul className="flex flex-col gap-3" aria-busy={loading}>
        {tickets.slice(0, 3).map((ticket) => (
          <TicketItem key={ticket.id} ticket={ticket} to={agentTicketPath(ticket.id)} />
        ))}
      </ul>
      {!loading && !unavailable && tickets.length === 0 && <p className="text-sm text-ink-soft">Belum ada tiket follow-up.</p>}
      <Button variant="outline" onClick={onOpenTickets} className="mt-auto w-full">
        Buka semua tiket
      </Button>
    </Card>
  )
}
