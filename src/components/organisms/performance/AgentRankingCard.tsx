import { formatNumber, formatPercent } from '../../../utilities/format'
import { ranking, type PerformanceReport } from '../../../utilities/performance/performance'
import { formatClock } from '../../../utilities/time'
import { Avatar, ProgressBar, Sparkline } from '../../atoms'
import { ChartCard } from '../../molecules'

const COLUMNS = ['#', 'Agent', 'Panggilan', 'Selesai langsung', 'Butuh tiket', 'AHT']
const TREND_UNIT = { today: 'hari', week: 'minggu', month: 'bulan' } as const

/** Agents ranked by % resolved on the call; doubles as the table view of the charts above. */
export function AgentRankingCard({ report }: { report: PerformanceReport }) {
  const rows = ranking(report)
  const trend = `Tren 4 ${TREND_UNIT[report.period]}`
  return (
    <ChartCard title="Peringkat agent" description={`Diurutkan berdasarkan % selesai langsung · ${report.periodLabel.toLowerCase()}`}>
      <div role="region" aria-label="Tabel peringkat agent, dapat digeser ke samping" tabIndex={0} className="-mx-1 min-w-0 overflow-x-auto px-1 focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
        <table className="w-full min-w-215 text-left">
          <thead>
            <tr className="bg-surface text-xs leading-4 text-ink-soft">
              {[...COLUMNS, trend].map((c, i, columns) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-4 py-3 font-normal ${i === 0 ? 'w-10 rounded-l-lg' : ''} ${i === columns.length - 1 ? 'w-36 rounded-r-lg' : ''}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) => (
              <tr key={a.agent.id} className="border-b border-hairline text-[13px] leading-5 last:border-0">
                <td className="px-4 py-3 font-medium text-ink-soft tabular-nums">{i + 1}</td>
                <th scope="row" className="px-4 py-3 font-normal">
                  <div className="flex items-center gap-3">
                    <Avatar initials={a.agent.initials} size="sm" tone={a.agent.tone} />
                    <div>
                      <p className="font-medium">{a.agent.name}</p>
                      <p className="text-xs leading-4 text-ink-soft">{a.agent.code ?? `#${a.agent.id}`}</p>
                    </div>
                  </div>
                </th>
                <td className="px-4 py-3 tabular-nums">{formatNumber(a.calls)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-50">
                      <ProgressBar value={Math.round(a.fcr * 1000) / 10} max={100} label={`Selesai langsung ${a.agent.name}`} color="bg-orange" />
                    </div>
                    <span className="font-medium tabular-nums">{formatPercent(a.fcr, 1)}</span>
                  </div>
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {formatNumber(a.escalated)} · {formatPercent(a.calls ? a.escalated / a.calls : 0)}
                </td>
                <td className="px-4 py-3 tabular-nums">{formatClock(a.ahtSeconds)}</td>
                <td className="px-4 py-3">
                  {a.fcrTrend.length > 1 ? (
                    <Sparkline values={a.fcrTrend} label={`${trend} selesai langsung: ${a.fcrTrend.map((v) => `${v}%`).join(', ')}`} />
                  ) : (
                    <span className="text-xs text-ink-soft">Data belum cukup</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
}
