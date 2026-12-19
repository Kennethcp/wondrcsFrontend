import { formatNumber } from '../../utilities/format'
import { formatClock } from '../../utilities/time'
import type { RttSample } from '../../types'
import { LegendItem } from './LegendItem'

/** At most this many columns; denser readings are grouped, keeping each group's worst RTT. */
const MAX_BARS = 48

function columns(samples: readonly RttSample[]) {
  const size = Math.ceil(samples.length / MAX_BARS)
  const out: RttSample[] = []
  for (let i = 0; i < samples.length; i += size) {
    const group = samples.slice(i, i + size)
    out.push({ second: group[0].second, ms: Math.max(...group.map((s) => s.ms)) })
  }
  return out
}

/**
 * Round-trip time over the call as columns (teal; orange above `limitMs`) with a dashed
 * limit line and a tooltip per column. Without samples it says the data is not recorded.
 */
export function RttChart({ samples, limitMs = 150, id }: { samples: readonly RttSample[]; limitMs?: number; id?: string }) {
  const title = (
    <h3 id={id} className="text-sm leading-5 font-bold">
      RTT selama panggilan
    </h3>
  )

  if (samples.length === 0) {
    return (
      <section aria-labelledby={id} className="flex flex-col gap-3">
        {title}
        <div className="relative h-25 overflow-hidden rounded-2xl border border-dashed border-line-strong bg-surface">
          <div aria-hidden="true" className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-0.5">
            {Array.from({ length: 44 }, (_, i) => (
              <span key={i} className="h-2 max-w-2.5 flex-1 rounded-t-sm bg-hairline" />
            ))}
          </div>
          <div className="relative flex h-full flex-col items-center justify-center gap-0.5 px-6 pb-4 text-center">
            <p className="text-[13px] leading-5 font-semibold">Belum ada data RTT</p>
            <p className="text-xs leading-4.5 text-ink-soft">Backend belum menyimpan statistik WebRTC (RTT, jitter, packet loss) per panggilan.</p>
          </div>
        </div>
      </section>
    )
  }

  const bars = columns(samples)
  const worst = Math.max(...samples.map((s) => s.ms))
  const scale = Math.max(limitMs * 1.25, worst * 1.1)
  const average = samples.reduce((sum, s) => sum + s.ms, 0) / samples.length
  const over = samples.filter((s) => s.ms > limitMs).length
  const summary = `RTT rata-rata ${formatNumber(Math.round(average))} ms, tertinggi ${formatNumber(Math.round(worst))} ms, ${over} dari ${samples.length} pengukuran di atas batas ${limitMs} ms`

  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {title}
        <ul className="flex gap-4">
          <LegendItem color="bg-[#72dcd3]" label="RTT" />
          <LegendItem color="bg-orange" label={`Di atas ${limitMs} ms`} />
        </ul>
      </div>
      <div className="rounded-2xl bg-surface px-4 pt-3 pb-2">
        <div role="img" aria-label={summary} className="relative h-19">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-dashed border-orange/70"
            style={{ bottom: `${(limitMs / scale) * 100}%` }}
          />
          <ul aria-hidden="true" className="relative flex h-full items-end justify-between gap-0.5">
            {bars.map((b) => (
              <li key={b.second} className="group relative flex h-full max-w-2.5 flex-1 items-end">
                <span
                  className={`w-full rounded-t-sm transition group-hover:brightness-90 ${b.ms > limitMs ? 'bg-orange' : 'bg-[#72dcd3]'}`}
                  style={{ height: `${Math.max(4, (b.ms / scale) * 100)}%` }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white tabular-nums group-hover:block">
                  {formatClock(b.second)} · {formatNumber(Math.round(b.ms))} ms
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden="true" className="mt-1.5 flex justify-between text-[11px] leading-4 text-ink-soft tabular-nums">
          <span>{formatClock(bars[0].second)}</span>
          <span>Batas {limitMs} ms</span>
          <span>{formatClock(bars.at(-1)?.second ?? 0)}</span>
        </div>
      </div>
    </section>
  )
}
