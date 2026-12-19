import { categoryLabel } from '../../utilities/labels'
import { callDurationLabel } from '../../utilities/agentHistory'
import { hourMinute } from '../../utilities/time'
import { CALL_OUTCOME, CATEGORY_TONE } from '../../lib/tones'
import type { CallRecord } from '../../types'
import { Pill } from '../atoms'

/** One call in "Riwayat panggilan hari ini". */
export function CallRow({ call }: { call: CallRecord }) {
  const outcome = CALL_OUTCOME[call.outcome]
  return (
    <li className="flex min-h-16 flex-wrap items-center gap-3 rounded-2xl bg-surface px-4 py-2">
      <time className="w-11 shrink-0 text-xs leading-4 font-medium text-ink-soft tabular-nums">{hourMinute(call.at)}</time>
      <div className="min-w-28 flex-1">
        <p className="truncate text-sm leading-5 font-bold">{call.name}</p>
        <p title="Call UUID" className="font-mono text-[11px] leading-4 break-all text-ink-soft">{call.id}</p>
        <p className="truncate text-xs leading-4 text-ink-soft">{call.detail}</p>
      </div>
      <Pill tone={CATEGORY_TONE[call.category]}>{categoryLabel(call.category)}</Pill>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Pill tone={outcome.tone}>{outcome.label}</Pill>
        <span className="text-xs font-bold tabular-nums">{callDurationLabel(call)}</span>
      </div>
    </li>
  )
}
