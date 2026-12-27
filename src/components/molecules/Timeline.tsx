import type { ReactNode } from 'react'
import { callEventLabel } from '../../utilities/labels'
import { timeOfDay } from '../../utilities/time'
import type { TimelineEvent, TimelineTone } from '../../types'

const DOT: Record<TimelineTone, string> = {
  orange: 'bg-orange',
  teal: 'bg-teal',
  red: 'bg-[#e5484d]',
  purple: 'bg-purple',
  blue: 'bg-[#3b82f6]',
  gray: 'bg-ink-soft',
  olive: 'bg-[#6b7410]',
}

/** Light ring around the dot; opaque so the rail does not show through. */
const HALO: Record<TimelineTone, string> = {
  orange: 'bg-[#ffe3cf]',
  teal: 'bg-[#cdf5f3]',
  red: 'bg-[#fbd9da]',
  purple: 'bg-[#e6dff8]',
  blue: 'bg-[#dbe8fe]',
  gray: 'bg-hairline',
  olive: 'bg-[#eef5b0]',
}

/** Vertical list of coloured dots joined by a rail. */
export function TimelineRail({ items, label }: { items: { key: string; tone: TimelineTone; content: ReactNode }[]; label: string }) {
  return (
    <ol aria-label={label} className="relative flex flex-col gap-6">
      {items.length > 1 && <span aria-hidden="true" className="absolute top-2 bottom-2 left-2.25 w-0.5 bg-hairline" />}
      {items.map(({ key, tone, content }) => (
        <li key={key} className="relative grid grid-cols-[20px_1fr] gap-x-2.5">
          <span aria-hidden="true" className={`grid size-5 place-items-center rounded-full ${HALO[tone]}`}>
            <span className={`size-2.5 rounded-full ${DOT[tone]}`} />
          </span>
          <div className="min-w-0">{content}</div>
        </li>
      ))}
    </ol>
  )
}

/** The events of a call, each with its time of day. */
export function Timeline({ events, label }: { events: TimelineEvent[]; label: string }) {
  return (
    <TimelineRail
      label={label}
      items={events.map((e, i) => ({
        key: `${e.code}-${e.at}-${i}`,
        tone: e.tone,
        content: (
          <>
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[13px] leading-5">
              <time className="text-xs font-medium text-[#8c8c8c] tabular-nums">{timeOfDay(e.at)}</time>
              <span className="font-bold">{callEventLabel(e.code)}</span>
            </p>
            <p className="text-xs leading-4.5 text-ink-soft">{e.detail}</p>
          </>
        ),
      }))}
    />
  )
}
