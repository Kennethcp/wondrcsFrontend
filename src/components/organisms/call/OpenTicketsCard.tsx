import type { Ticket } from '../../../types'
import { Card, Heading, Pill } from '../../atoms'
import { TicketItem } from '../../molecules'

export function OpenTicketsCard({ tickets, loading = false }: { tickets: Ticket[]; loading?: boolean }) {
  return (
    <Card className="gap-4 pt-5" labelledBy="open-tickets-title">
      <div className="flex items-center justify-between gap-2">
        <Heading id="open-tickets-title">Tiket terbuka</Heading>
        <Pill tone="brand">{loading ? '…' : tickets.length}</Pill>
      </div>
      {loading && tickets.length === 0 ? (
        <p role="status" className="text-sm text-ink-soft">Memuat tiket nasabah…</p>
      ) : tickets.length === 0 ? (
        <p className="rounded-[14px] bg-surface px-3.5 py-3 text-[13px] leading-4.5 text-ink-soft">
          Tidak ada tiket terbuka untuk penelepon ini.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {tickets.map((ticket) => (
            <TicketItem key={ticket.id} ticket={ticket} layout="inline" />
          ))}
        </ul>
      )}
    </Card>
  )
}
