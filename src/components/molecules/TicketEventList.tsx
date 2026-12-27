import type { ApiStaffTicketEvent } from '../../api/types'
import { shortDate } from '../../utilities/date'
import { TICKET_ACTOR_LABEL, ticketEventLabel } from '../../utilities/labels'
import { hourMinute } from '../../utilities/time'
import { TICKET_EVENT_TONE, TICKET_STATUS } from '../../utilities/tones'
import { TimelineRail } from './Timeline'

/** A ticket's full history, newest first: what happened, when, by whom, and any message. */
export function TicketEventList({ events }: { events: ApiStaffTicketEvent[] }) {
  const items = [...events]
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
    .map((e, i) => {
      const at = Date.parse(e.occurredAt)
      const role = TICKET_ACTOR_LABEL[e.actorType]
      const from = e.fromStatus && TICKET_STATUS[e.fromStatus]?.label
      const to = e.toStatus && TICKET_STATUS[e.toStatus]?.label
      return {
        key: `${e.occurredAt}-${e.type}-${i}`,
        tone: TICKET_EVENT_TONE[e.type] ?? 'gray',
        content: (
          <>
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-5">
              <span className="font-bold">{ticketEventLabel(e.type)}</span>
              {from && to && from !== to && <span className="text-ink-soft">{from} → {to}</span>}
            </p>
            <p className="text-xs leading-4.5 text-ink-soft">
              <time className="tabular-nums" dateTime={e.occurredAt}>{shortDate(at)}, {hourMinute(at)}</time>
              {' · '}
              {e.actorName ? `${e.actorName}${role ? ` (${role})` : ''}` : role ?? 'Tidak diketahui'}
            </p>
            {e.message?.trim() && (
              <div className={`mt-2 rounded-2xl px-4 py-3 ${e.isPublic ? 'bg-[#def4f1]' : 'bg-[#ece6fa]'}`}>
                <p className={`text-xs leading-4 font-bold ${e.isPublic ? 'text-[#0e6b63]' : 'text-[#5b43a6]'}`}>
                  {e.isPublic ? 'Publik · terlihat nasabah' : 'Internal · hanya staf'}
                </p>
                <p className="mt-1 text-[13px] leading-4.75 break-words whitespace-pre-wrap">{e.message.trim()}</p>
              </div>
            )}
          </>
        ),
      }
    })
  return <TimelineRail items={items} label="Riwayat tiket" />
}
