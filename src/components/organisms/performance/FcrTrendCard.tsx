import { useId } from 'react'
import type { FcrPoint } from '../../../lib/myPerformance'
import { ChartCard } from '../../molecules'

/** Gridline step: 10 points for a narrow range, 25 for a wide one (e.g. 0–100%). */
const stepFor = (spread: number) => (spread > 40 ? 25 : 10)

/** % resolved on the call over the last four periods; the current one is emphasised. */
export function FcrTrendCard({ description, points }: { description: string; points: FcrPoint[] }) {
  const gradient = useId()
  const values = points.map((p) => p.pct)
  const step = stepFor(Math.max(...values) - Math.min(...values))
  const low = Math.max(0, Math.floor((Math.min(...values) - 5) / step) * step)
  const high = Math.min(100, Math.ceil((Math.max(...values) + 5) / step) * step)
  const ticks = Array.from({ length: (high - low) / step + 1 }, (_, i) => high - i * step)
  const y = (v: number) => ((high - v) / (high - low)) * 100
  const x = (i: number) => (points.length > 1 ? 5 + (i / (points.length - 1)) * 90 : 50)
  const line = points.map((p, i) => `${x(i)},${y(p.pct)}`).join(' ')
  const last = points.length - 1

  return (
    <ChartCard title="Tren selesai langsung" description={description}>
      <div className="grid grid-cols-[32px_1fr] gap-x-3">
        <div aria-hidden="true" className="relative mt-6 h-56">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 text-xs text-ink-soft tabular-nums" style={{ top: `${y(t)}%` }}>
              {t}%
            </span>
          ))}
        </div>
        <div className="relative mt-6 h-56">
          {ticks.map((t) => (
            <span
              key={t}
              aria-hidden="true"
              className={`absolute inset-x-0 h-px ${t === low ? 'bg-[#d4d4d4]' : 'bg-[#efefef]'}`}
              style={{ top: `${y(t)}%` }}
            />
          ))}
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#ff8838" stopOpacity={0.22} />
                <stop offset="1" stopColor="#ff8838" stopOpacity={0} />
              </linearGradient>
            </defs>
            <polygon points={`${x(0)},100 ${line} ${x(last)},100`} fill={`url(#${gradient})`} />
            <polyline
              points={line}
              fill="none"
              stroke="#ff8838"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ul>
            {points.map((p, i) => {
              const current = i === last
              return (
                <li
                  key={p.label}
                  className="group absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center"
                  style={{ left: `${x(i)}%`, top: `${y(p.pct)}%` }}
                >
                  <span
                    aria-hidden="true"
                    className={`block rounded-full ${current ? 'size-3 bg-orange ring-2 ring-white' : 'size-2.5 border-2 border-orange bg-white'}`}
                  />
                  <span
                    className={`absolute bottom-full left-1/2 -translate-x-1/2 -translate-y-0.5 tabular-nums ${current ? 'text-[13px] leading-5 font-medium' : 'text-xs leading-4'}`}
                  >
                    {Math.round(p.pct)}%<span className="sr-only"> selesai langsung · {p.label}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-full left-1/2 z-10 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white group-hover:block"
                  >
                    {p.label} · {p.pct.toLocaleString('id-ID', { maximumFractionDigits: 1 })}% selesai langsung
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        <span />
        <ul aria-hidden="true" className="relative mt-2 h-4">
          {points.map((p, i) => (
            <li
              key={p.label}
              className={`absolute -translate-x-1/2 text-xs leading-4 whitespace-nowrap ${i === last ? 'text-ink' : 'text-ink-soft'}`}
              style={{ left: `${x(i)}%` }}
            >
              {p.label}
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  )
}
