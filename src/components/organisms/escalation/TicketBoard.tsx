import { categoryLabel } from '../../../lib/labels'
import { person } from '../../../lib/people'
import { BOARD_COLUMNS, boardColumn, ticketClock } from '../../../lib/supervisor'
import type { EscalationTicket } from '../../../types'
import { EscalationTicketCard } from '../../molecules'

/** Four SLA columns: unassigned, in progress, overdue, completed. */
export function TicketBoard({
  tickets,
  now,
  onAssign,
}: {
  tickets: EscalationTicket[]
  now: number
  onAssign: (ticket: EscalationTicket) => void
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {BOARD_COLUMNS.map((column) => {
        const items = tickets.filter((t) => boardColumn(t, now) === column.key)
          .sort((a, b) => column.key === 'COMPLETED'
            ? (b.completedAt ?? 0) - (a.completedAt ?? 0)
            : a.dueAt - b.dueAt)
        const headingId = `board-${column.key}`
        return (
          <section
            key={column.key}
            aria-labelledby={headingId}
            className={`flex min-h-60 flex-col gap-4 rounded-3xl p-3 pb-4 ${column.panel}`}
          >
            <div className="flex items-center gap-2 px-2 pt-2">
              <span aria-hidden="true" className={`size-2.5 rounded-full ${column.dot}`} />
              <h2 id={headingId} className="flex-1 text-[15px] leading-5.5 font-bold">
                {column.title}
              </h2>
              <span className="grid h-6 min-w-7 place-items-center rounded-full bg-white px-2 text-xs font-bold tabular-nums">
                {items.length}
                <span className="sr-only"> tiket</span>
              </span>
            </div>
            {items.length === 0 ? (
              <p className="px-2 py-6 text-center text-[13px] text-ink-soft">Tidak ada tiket.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((t) => (
                  <EscalationTicketCard
                    key={t.id}
                    id={t.id}
                    subject={t.subject}
                    category={categoryLabel(t.category)}
                    categoryTag={column.tag}
                    clock={ticketClock(t, now)}
                    assignee={t.assigneeId ? person(t.assigneeId, t.assigneeName ?? `Staf #${t.assigneeId}`) : undefined}
                    onAssign={t.status === 'COMPLETED' ? undefined : () => onAssign(t)}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
