import { categoryLabel } from '../../utilities/labels'
import { isOpenTicket } from '../../utilities/tickets'
import { TICKET_STATUS } from '../../utilities/tones'
import type { Ticket } from '../../types'
import { Pill } from '../atoms'

/** Selectable ticket in the Ticket page list. */
export function TicketListItem({ ticket: t, owner, active, onSelect }: { ticket: Ticket; owner?: string; active: boolean; onSelect: () => void }) {
  const isOpen = isOpenTicket(t)
  const s = TICKET_STATUS[t.status]
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'true' : undefined}
        className={`flex w-full flex-col gap-1 rounded-2xl p-4 text-left transition ${
          active ? 'bg-[#fff3ea] ring-2 ring-orange' : 'bg-surface hover:bg-field'
        }`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm leading-5 font-bold">{t.id}</span>
          {t.sla && isOpen ? <Pill tone="red">{t.sla}</Pill> : <Pill tone={s.tone}>{s.label}</Pill>}
        </span>
        <span className="truncate text-[13px] leading-4.5 font-medium">{t.subject}</span>
        <span className="truncate text-xs leading-4 text-ink-soft">
          {categoryLabel(t.category)} · {t.customer}
        </span>
        {owner && <span className="truncate text-xs leading-4 text-ink-soft">Penanggung jawab: <span className="font-bold text-ink">{owner}</span></span>}
      </button>
    </li>
  )
}
