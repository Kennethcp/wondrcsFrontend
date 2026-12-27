import { categoryLabel } from '../../utilities/labels'
import { callDurationLabel } from '../../utilities/agentHistory'
import { hourMinute } from '../../utilities/time'
import { CALL_OUTCOME, CATEGORY_TONE } from '../../utilities/tones'
import type { CallRecord } from '../../types'
import { Pill } from '../atoms'

/** One call in "Riwayat panggilan hari ini"; pressing anywhere on it opens the detail. */
export function CallRow({ call, onOpen }: { call: CallRecord; onOpen: () => void }) {
  const outcome = CALL_OUTCOME[call.outcome]
  return (
    <li className="relative grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-2xl bg-surface px-3 py-3 transition-colors hover:bg-[#fff1e6] @min-[30rem]:grid-cols-[2.75rem_minmax(0,1fr)_auto] @min-[30rem]:px-4 @min-[30rem]:py-2.5">
      <time className="self-start pt-0.5 text-xs leading-4 font-medium text-ink-soft tabular-nums @min-[30rem]:self-center @min-[30rem]:pt-0">{hourMinute(call.at)}</time>
      <div className="min-w-0">
        {/* The button's ::after covers the whole row. */}
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Lihat detail panggilan ${call.name}, ${hourMinute(call.at)}`}
          className="block w-full text-left text-sm leading-5 font-bold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-orange focus-visible:after:ring-inset"
        >
          <span className="block truncate">{call.name}</span>
        </button>
        <p title="Call UUID" className="font-mono text-[11px] leading-4 break-all text-ink-soft">{call.id}</p>
        <p className="truncate text-xs leading-4 text-ink-soft">{call.detail}</p>
      </div>
      <div className="col-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-hairline/70 pt-2 @min-[30rem]:col-span-1 @min-[30rem]:grid-cols-[7.5rem_5.5rem] @min-[30rem]:border-t-0 @min-[30rem]:pt-0">
        <div className="justify-self-start">
          <Pill tone={CATEGORY_TONE[call.category]}>{categoryLabel(call.category)}</Pill>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Pill tone={outcome.tone}>{outcome.label}</Pill>
          <span className="text-xs leading-4 font-bold tabular-nums">{callDurationLabel(call)}</span>
        </div>
      </div>
    </li>
  )
}
