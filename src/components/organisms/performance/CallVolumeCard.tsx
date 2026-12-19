import { formatNumber, niceStep } from '../../../utilities/format'
import type { VolumeBucket } from '../../../lib/myPerformance'
import { ChartCard, LegendItem } from '../../molecules'

const TICKS = 3

/**
 * Calls per hour / day / week as stacked columns: resolved on the call at the
 * baseline, the calls that needed a ticket on top, the total above the column.
 */
export function CallVolumeCard({
  title,
  buckets,
  labels = { resolved: 'Selesai langsung', other: 'Butuh tiket' },
}: {
  title: string
  buckets: VolumeBucket[]
  labels?: { resolved: string; other: string }
}) {
  const step = niceStep(Math.max(1, ...buckets.map((b) => b.calls)) / TICKS)
  const max = step * TICKS
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => max - i * step)

  return (
    <ChartCard
      title={title}
      description={`${labels.resolved} dan ${labels.other} · ${buckets[0]?.label}–${buckets.at(-1)?.label}`}
      legend={
        <>
          <LegendItem color="bg-orange" label={labels.resolved} />
          <LegendItem color="bg-purple" label={labels.other} />
        </>
      }
    >
      <div className="grid grid-cols-[28px_1fr] gap-x-3">
        <div aria-hidden="true" className="relative mt-6 h-51">
          {ticks.map((t, i) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 text-xs text-ink-soft tabular-nums" style={{ top: `${(i / TICKS) * 100}%` }}>
              {formatNumber(t)}
            </span>
          ))}
        </div>
        <div className="relative mt-6 h-51">
          {ticks.map((t, i) => (
            <span
              key={t}
              aria-hidden="true"
              className={`absolute inset-x-0 h-px ${i === TICKS ? 'bg-[#d4d4d4]' : 'bg-[#efefef]'}`}
              style={{ top: `${(i / TICKS) * 100}%` }}
            />
          ))}
          <ul className="relative flex h-full items-end">
            {buckets.map((b) => (
              <li key={b.label} className="group relative flex h-full flex-1 items-end justify-center">
                <span className="relative flex w-[60%] max-w-10 flex-col gap-0.5" style={{ height: `${(b.calls / max) * 100}%` }}>
                  {b.calls > 0 && (
                    <span aria-hidden="true" className="absolute inset-x-0 -top-6 text-center text-xs leading-4 tabular-nums">
                      {formatNumber(b.calls)}
                    </span>
                  )}
                  {b.escalated > 0 && (
                    <span className="rounded-t-md bg-purple transition group-hover:brightness-95" style={{ flex: `${b.escalated} 1 0` }} />
                  )}
                  {b.resolved > 0 && (
                    <span
                      className={`bg-orange transition group-hover:brightness-95 ${b.escalated ? '' : 'rounded-t-md'}`}
                      style={{ flex: `${b.resolved} 1 0` }}
                    />
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white group-hover:block"
                >
                  {b.label} · {labels.resolved} {formatNumber(b.resolved)} · {labels.other} {formatNumber(b.escalated)}
                </span>
                <span className="sr-only">
                  {b.label}: {b.calls} panggilan, {b.resolved} {labels.resolved}, {b.escalated} {labels.other}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <span />
        <ul aria-hidden="true" className="mt-2 flex">
          {buckets.map((b) => (
            <li key={b.label} className="flex-1 text-center text-xs text-ink-soft">
              {b.label}
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  )
}
