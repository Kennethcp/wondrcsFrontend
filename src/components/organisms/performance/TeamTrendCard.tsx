import { formatNumber, niceStep } from '../../../utilities/format'
import type { buildReport } from '../../../utilities/performance/performance'
import { ChartCard } from '../../molecules'

const TICKS = 4

/**
 * Call volume and % resolved on the call per bucket. The two measures have
 * different scales, so they get two aligned plots instead of a dual axis.
 */
export function TeamTrendCard({ report }: { report: ReturnType<typeof buildReport> }) {
  const { trend } = report
  const step = niceStep(Math.max(1, ...trend.map((t) => t.calls)) / TICKS)
  const volumeMax = step * TICKS
  const volumeTicks = Array.from({ length: TICKS + 1 }, (_, i) => volumeMax - i * step)

  const fcrLow = Math.floor((Math.min(...trend.map((t) => t.fcr)) - 3) / 5) * 5
  const fcrHigh = Math.ceil((Math.max(...trend.map((t) => t.fcr)) + 3) / 5) * 5
  const fcrMid = (fcrHigh + fcrLow) / 2
  const fcrTicks = Number.isInteger(fcrMid) ? [fcrHigh, fcrMid, fcrLow] : [fcrHigh, fcrLow]
  const fcrY = (v: number) => ((fcrHigh - v) / (fcrHigh - fcrLow)) * 100
  const x = (i: number) => ((i + 0.5) / trend.length) * 100

  return (
    <ChartCard title={report.trendTitle} description={`Volume panggilan dan % selesai langsung · ${trend[0]?.label}–${trend.at(-1)?.label}`}>
      <div className="grid grid-cols-[40px_1fr] gap-x-3">
        <p className="col-span-2 mb-4 text-xs leading-4 font-medium text-ink-soft">Total panggilan</p>
        <div aria-hidden="true" className="relative h-45">
          {volumeTicks.map((t, i) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 text-xs text-ink-soft tabular-nums" style={{ top: `${(i / TICKS) * 100}%` }}>
              {formatNumber(t)}
            </span>
          ))}
        </div>
        <div className="relative h-45">
          {volumeTicks.map((t, i) => (
            <span
              key={t}
              aria-hidden="true"
              className={`absolute inset-x-0 h-px ${i === TICKS ? 'bg-[#d4d4d4]' : 'bg-[#efefef]'}`}
              style={{ top: `${(i / TICKS) * 100}%` }}
            />
          ))}
          <ul className="relative flex h-full items-end">
            {trend.map((t) => (
              <li key={t.label} className="group relative flex h-full flex-1 items-end justify-center">
                <span
                  className="relative flex w-[44%] max-w-14 justify-center rounded-t-md bg-[#ffc6a6] transition group-hover:bg-[#ffb385]"
                  style={{ height: `${(t.calls / volumeMax) * 100}%` }}
                >
                  <span className="absolute top-1.5 text-xs tabular-nums">{formatNumber(t.calls)}</span>
                </span>
                <span className="pointer-events-none absolute -top-2 z-10 hidden -translate-y-full rounded-lg bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                  {t.label} · {formatNumber(t.calls)} panggilan · {t.fcr}% selesai langsung
                </span>
                <span className="sr-only">
                  {t.label}: {t.calls} panggilan
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="col-span-2 mt-6 mb-4 text-xs leading-4 font-medium text-[#007976]">% selesai langsung</p>
        <div aria-hidden="true" className="relative h-20">
          {fcrTicks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 text-xs text-[#007976] tabular-nums" style={{ top: `${fcrY(t)}%` }}>
              {t}%
            </span>
          ))}
        </div>
        <div className="relative h-20">
          {fcrTicks.map((t) => (
            <span key={t} aria-hidden="true" className="absolute inset-x-0 h-px bg-[#efefef]" style={{ top: `${fcrY(t)}%` }} />
          ))}
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <polyline
              points={trend.map((t, i) => `${x(i)},${fcrY(t.fcr)}`).join(' ')}
              fill="none"
              stroke="#007976"
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ul>
            {trend.map((t, i) => (
              <li
                key={t.label}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x(i)}%`, top: `${fcrY(t.fcr)}%` }}
                title={`${t.label}: ${t.fcr}% selesai langsung`}
              >
                <span aria-hidden="true" className="block size-2.5 rounded-full border-2 border-[#007976] bg-white" />
                <span className="absolute -top-5.5 left-1/2 -translate-x-1/2 text-[13px] leading-5 font-medium tabular-nums">
                  {t.fcr}%<span className="sr-only"> selesai langsung pada {t.label}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <span />
        <ul aria-hidden="true" className="mt-2 flex">
          {trend.map((t) => (
            <li key={t.label} className="flex-1 text-center text-xs text-ink-soft">
              {t.label}
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  )
}
