import { categoryLabel } from '../../lib/labels'
import { formatClock, hourMinute } from '../../lib/time'
import { CATEGORY_TONE } from '../../lib/tones'
import type { CallRecord } from '../../types'
import { Pill } from '../atoms'

/** One call in "Riwayat panggilan hari ini". */
export function CallRow({ call }: { call: CallRecord }) {
  return (
    <li className="flex min-h-16 items-center gap-4 rounded-2xl bg-surface px-4 py-2">
      <time className="w-11 shrink-0 text-xs leading-4 font-medium text-ink-soft tabular-nums">{hourMinute(call.at)}</time>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm leading-5 font-bold">{call.name}</p>
        <p className="truncate text-xs leading-4 text-ink-soft">{call.detail}</p>
      </div>
      <Pill tone={CATEGORY_TONE[call.category]}>{categoryLabel(call.category)}</Pill>
      <span className={`w-12 shrink-0 text-sm leading-5 font-bold tabular-nums ${call.outcome === 'MISSED' ? 'text-[#b42318]' : ''}`}>
        {call.outcome === 'MISSED' ? 'Lewat' : formatClock(call.durationSeconds)}
      </span>
    </li>
  )
}
