import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatNumber, formatPercent } from '../../../utilities/format'
import { categoryLabel } from '../../../utilities/labels'
import type { PerformanceSummary } from '../../../utilities/performance/performance'
import { ChartCard } from '../../molecules'

/** Donut: share of calls resolved on the call vs. needing a ticket. */
export function CallOutcomeCard({ report }: { report: PerformanceSummary }) {
  const { totals, categories } = report
  const outcomes = [
    { name: 'Selesai langsung', value: totals.resolved, fill: '#ff8838' },
    { name: 'Butuh tiket', value: totals.escalated, fill: '#9b83dc' },
  ].filter((item) => item.value > 0)
  const top = [...categories].sort((a, b) => b.escalated - a.escalated)[0]

  return (
    <ChartCard title="Hasil panggilan" description={`${formatNumber(totals.calls)} panggilan · ${report.periodLabel.toLowerCase()}`}>
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-4 sm:justify-start sm:gap-6">
        <figure className="relative size-42 shrink-0">
          <div className="size-full" role="img" aria-label={`${formatPercent(totals.fcr)} selesai langsung`}>
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 168, height: 168 }}>
              <PieChart>
                <Pie data={outcomes} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="100%" startAngle={90} endAngle={-270} paddingAngle={outcomes.length > 1 ? 2 : 0} stroke="none" isAnimationActive={false} />
                <Tooltip formatter={(value) => `${formatNumber(Number(value))} panggilan`} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <figcaption className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[31px] leading-9.5 font-semibold tabular-nums">{formatPercent(totals.fcr)}</span>
            <span className="text-xs leading-4 text-ink-soft">selesai langsung</span>
          </figcaption>
        </figure>
        <dl className="flex min-w-0 flex-col gap-4 sm:min-w-40">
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
