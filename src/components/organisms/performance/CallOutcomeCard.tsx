import { formatNumber, formatPercent } from '../../../utilities/format'
import { categoryLabel } from '../../../utilities/labels'
import type { PerformanceSummary } from '../../../lib/performance'
import { ChartCard } from '../../molecules'

const R = 69
const C = 2 * Math.PI * R
const GAP = 3

/** Donut: share of calls resolved on the call vs. needing a ticket. */
export function CallOutcomeCard({ report }: { report: PerformanceSummary }) {
  const { totals, categories } = report
  const resolvedLen = Math.max(0, totals.fcr * C - GAP)
  const ticketLen = Math.max(0, (1 - totals.fcr) * C - GAP)
  const top = [...categories].sort((a, b) => b.escalated - a.escalated)[0]

  return (
    <ChartCard title="Hasil panggilan" description={`${formatNumber(totals.calls)} panggilan · ${report.periodLabel.toLowerCase()}`}>
      <div className="flex flex-wrap items-center gap-6">
        <figure className="relative size-42 shrink-0">
          <svg viewBox="0 0 168 168" className="size-full -rotate-90" role="img" aria-label={`${formatPercent(totals.fcr)} selesai langsung`}>
            <circle cx="84" cy="84" r={R} fill="none" stroke="#ff8838" strokeWidth={30} strokeDasharray={`${resolvedLen} ${C}`} />
            <circle
              cx="84"
              cy="84"
              r={R}
              fill="none"
              stroke="#9b83dc"
              strokeWidth={30}
              strokeDasharray={`${ticketLen} ${C}`}
              strokeDashoffset={-(totals.fcr * C)}
            />
          </svg>
          <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[31px] leading-9.5 font-semibold tabular-nums">{formatPercent(totals.fcr)}</span>
            <span className="text-xs leading-4 text-ink-soft">selesai langsung</span>
          </figcaption>
        </figure>
        <dl className="flex min-w-40 flex-col gap-4">
          <div>
            <dt className="flex items-center gap-2 text-[13px] leading-5 text-ink-soft">
              <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-orange" />
              Selesai langsung
            </dt>
            <dd className="text-[13px] leading-5 font-medium tabular-nums">
              {formatNumber(totals.resolved)} panggilan · {formatPercent(totals.fcr)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 text-[13px] leading-5 text-ink-soft">
              <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-purple" />
              Butuh tiket
            </dt>
            <dd className="text-[13px] leading-5 font-medium tabular-nums">
              {formatNumber(totals.escalated)} panggilan · {formatPercent(totals.ticketShare)}
            </dd>
          </div>
        </dl>
      </div>
      {top && (
        <p className="rounded-xl bg-[#f4f8d0] px-4 py-3 text-[13px] leading-5">
          Tiket terbanyak dari kategori <span className="font-bold">{categoryLabel(top.category)}</span>: {formatNumber(top.escalated)} dari{' '}
          {formatNumber(top.calls)} panggilan.
        </p>
      )}
    </ChartCard>
  )
}
