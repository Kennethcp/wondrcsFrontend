import { formatNumber, formatPercent } from '../../../utilities/format'
import { categoryLabel } from '../../../utilities/labels'
import type { CategoryStats, PerformanceSummary } from '../../../lib/performance'
import { SplitBar } from '../../atoms'
import { ChartCard, LegendItem } from '../../molecules'

const legend = (
  <>
    <LegendItem color="bg-orange" label="Selesai langsung" />
    <LegendItem color="bg-purple" label="Butuh tiket" />
  </>
)

/** "9 selesai (50%) · 9 tiket (50%)": the two shares always add up to 100%. */
function splitText(c: CategoryStats) {
  const resolvedPct = c.calls ? Math.round((c.resolved / c.calls) * 100) : 0
  return `${formatNumber(c.resolved)} selesai (${formatPercent(resolvedPct / 100)}) · ${formatNumber(c.escalated)} tiket (${formatPercent(c.calls ? 1 - resolvedPct / 100 : 0)})`
}

/**
 * Per call category: resolved on the call vs. needed a ticket, highest ticket
 * share first. `wide` (Performa Saya) puts the legend on top and spells out both shares.
 */
export function CategoryBreakdownCard({ report, variant = 'compact' }: { report: PerformanceSummary; variant?: 'compact' | 'wide' }) {
  const wide = variant === 'wide'
  return (
    <ChartCard
      title="Panggilan per kategori"
      description={wide ? 'Selesai langsung vs. butuh tiket · diurutkan dari % tiket tertinggi' : 'Selesai langsung vs. butuh tiket · urut % tiket tertinggi'}
      legend={wide && legend}
    >
      <ul className="flex flex-col gap-4">
        {report.categories.map((c) => (
          <li key={c.category} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] leading-5">
              {wide ? (
                <>
                  <span>
                    <span className="font-medium">{categoryLabel(c.category)}</span>
                    <span className="ml-2 text-xs leading-4 text-ink-soft tabular-nums">{formatNumber(c.calls)} panggilan</span>
                  </span>
                  <span className="tabular-nums">{splitText(c)}</span>
                </>
              ) : (
                <>
                  <span className="font-medium">{categoryLabel(c.category)}</span>
                  <span className="tabular-nums">
                    {formatNumber(c.calls)} · {formatNumber(c.escalated)} tiket ({formatPercent(c.ticketShare)})
                  </span>
                </>
              )}
            </div>
            <SplitBar
              size="sm"
              first={c.resolved}
              second={c.escalated}
              max={c.calls}
              label={`${categoryLabel(c.category)}:${c.resolved} selesai langsung, ${c.escalated} butuh tiket`}
            />
          </li>
        ))}
      </ul>
      {!wide && <ul className="mt-auto flex gap-5">{legend}</ul>}
    </ChartCard>
  )
}
