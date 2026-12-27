import type { TeamAgent } from '../../types'
import { ArrowDropdownIcon, Avatar, Button, Pill, type PillTone } from '../atoms'

/** Ticket card on the SLA board (render inside a <ul>). */
export function EscalationTicketCard({
  id,
  subject,
  category,
  categoryTag,
  clock,
  assignee,
  onAssign,
  onOpen,
}: {
  id: string
  subject: string
  category: string
  /** Tailwind bg-* class matching the column. */
  categoryTag: string
  clock: { label: string; tone: PillTone }
  assignee?: TeamAgent
  onAssign?: () => void
  /** Opens the ticket's detail; pressing anywhere on the card does it. */
  onOpen?: () => void
}) {
  return (
    <li className={`relative flex flex-col gap-2.5 rounded-[18px] bg-white p-4 shadow-card ${onOpen ? 'transition hover:bg-[#fcfcfa]' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm leading-5 font-bold tabular-nums">{id}</p>
        <Pill tone={clock.tone}>{clock.label}</Pill>
      </div>
      <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] leading-3.5 font-bold ${categoryTag}`}>{category}</span>
      {onOpen ? (
        // The button's ::after covers the whole card; the assign buttons sit above it.
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Lihat detail ${id}: ${subject}`}
          className="text-left text-[13px] leading-4.75 font-medium after:absolute after:inset-0 after:rounded-[18px] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-orange focus-visible:after:ring-inset"
        >
          {subject}
        </button>
      ) : (
        <p className="text-[13px] leading-4.75 font-medium">{subject}</p>
      )}
      <div className="mt-1 border-t border-[#efefef] pt-2.5">
        {assignee ? (
          <div className="flex items-center gap-2">
            <Avatar initials={assignee.initials} size="xs" />
            <span className="min-w-0 flex-1 truncate text-[13px] leading-4.5 font-medium">{assignee.name}</span>
            {onAssign && <button
              type="button"
              onClick={onAssign}
              aria-label={`Pindahkan ${id} ke staf lain`}
              className="relative z-10 flex h-8 items-center gap-1 rounded-full bg-field pr-2 pl-3.5 text-xs font-bold transition hover:bg-[#ececec]"
            >
              Pindahkan
              <ArrowDropdownIcon className="size-5" />
            </button>}
          </div>
        ) : onAssign ? (
          <Button variant="primary" size="sm" className="relative z-10 w-full" onClick={onAssign} aria-label={`Tugaskan staf untuk ${id}`}>
            Tugaskan staf
          </Button>
        ) : null}
      </div>
    </li>
  )
}
