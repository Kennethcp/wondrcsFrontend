import { callEventLabel } from '../../utilities/labels'
import { timeOfDay } from '../../utilities/time'
import type { TimelineEvent, TimelineTone } from '../../types'

const DOT: Record<TimelineTone, string> = {
  orange: 'bg-orange',
  teal: 'bg-teal',
  red: 'bg-[#e5484d]',
  purple: 'bg-purple',
  gray: 'bg-ink-soft',
  olive: 'bg-[#6b7410]',
}

/** Vertical CALL_EVENT list with a rail. */
export function Timeline({ events, label }: { events: TimelineEvent[]; label: string }) {
  return (
    <ol aria-label={label} className="relative flex flex-col gap-6">
      {events.length > 1 && <span aria-hidden="true" className="absolute top-2 bottom-2 left-1.25 w-0.5 bg-hairline" />}
      {events.map((e, i) => (
        <li key={`${e.code}-${e.at}-${i}`} className="relative grid grid-cols-[12px_1fr] gap-x-3">
          <span aria-hidden="true" className={`mt-0.75 size-3 rounded-full ring-2 ring-white ${DOT[e.tone]}`} />
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-4.5">
              <time className="text-xs font-medium text-[#8c8c8c] tabular-nums">{timeOfDay(e.at)}</time>
              <span className="font-bold">{callEventLabel(e.code)}</span>
            </p>
            <p className="text-xs leading-4.5 text-ink-soft">{e.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
