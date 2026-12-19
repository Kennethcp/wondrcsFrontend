import { timeOfDay } from '../../utilities/time'
import { shortDate } from '../../utilities/date'
import type { TicketNote } from '../../types'

/** A public (teal) or internal (purple) ticket note. */
export function TicketNoteItem({ note }: { note: TicketNote }) {
  const isPublic = note.visibility === 'public'
  return (
    <li className={`rounded-2xl px-4 py-3 ${isPublic ? 'bg-[#def4f1]' : 'bg-[#ece6fa]'}`}>
      <p className="flex items-center justify-between gap-2 text-xs leading-4">
        <span className={`font-bold ${isPublic ? 'text-[#0e6b63]' : 'text-[#5b43a6]'}`}>
          {isPublic ? 'Publik · terlihat nasabah' : 'Internal · hanya staf'}
        </span>
        <time className="text-ink-soft tabular-nums">
          {shortDate(note.at)} {timeOfDay(note.at).slice(0, 5)}
        </time>
      </p>
      <p className="mt-1 text-[13px] leading-4.75">{note.text}</p>
    </li>
  )
}
