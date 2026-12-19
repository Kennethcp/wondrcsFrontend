import { formatNumber, formatPercent } from '../../../utilities/format'
import type { PerformanceReport } from '../../../lib/performance'
import { SplitBar } from '../../atoms'
import { ChartCard, LegendItem } from '../../molecules'

/** Horizontal stacked bars: resolved on the call vs. needed a ticket, per agent. */
export function CallsPerAgentCard({ report }: { report: PerformanceReport }) {
  const agents = [...report.agents].sort((a, b) => b.calls - a.calls)
  const max = Math.max(1, ...agents.map((a) => a.calls))
  return (
    <ChartCard
      title="Panggilan per agent"
      description="Diurutkan dari volume terbanyak · angka = total · % selesai langsung"
      legend={
        <>
          <LegendItem color="bg-orange" label="Selesai langsung" />
          <LegendItem color="bg-purple" label="Butuh tiket" />
        </>
      }
    >
      <ul className="flex flex-col gap-3">
        {agents.map((a) => (
          <li key={a.agent.id} className="group relative grid grid-cols-[72px_1fr] items-center gap-3">
            <span className="truncate text-[13px] leading-5">{a.agent.name}</span>
            <span className="flex items-center gap-3">
              <span className="min-w-0" style={{ width: `${(a.calls / max) * 80}%` }}>
                <SplitBar
                  first={a.resolved}
                  second={a.escalated}
                  max={a.calls}
                  label={`${a.agent.name}: ${a.resolved} selesai langsung, ${a.escalated} butuh tiket`}
                />
              </span>
              <span className="shrink-0 text-xs leading-4 whitespace-nowrap text-ink-soft tabular-nums">
                {formatNumber(a.calls)} · {formatPercent(a.fcr)}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 left-21 z-10 hidden rounded-lg bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white group-hover:block"
            >
              Selesai langsung {formatNumber(a.resolved)} · Butuh tiket {formatNumber(a.escalated)}
            </span>
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}
