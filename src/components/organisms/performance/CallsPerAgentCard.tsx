import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber, formatPercent } from '../../../utilities/format'
import type { PerformanceReport } from '../../../utilities/performance/performance'
import { ChartCard, LegendItem } from '../../molecules'

const ROW_HEIGHT = 30

/** Horizontal stacked bars sharing one volume scale, sorted by Agent call count. */
export function CallsPerAgentCard({ report }: { report: PerformanceReport }) {
  const agents = [...report.agents].sort((a, b) => b.calls - a.calls)
  const max = Math.max(1, ...agents.map((agent) => agent.calls))
  const data = agents.map((row) => ({ id: row.agent.id, name: row.agent.name, resolved: row.resolved, escalated: row.escalated }))
  const height = Math.max(ROW_HEIGHT, agents.length * ROW_HEIGHT)
  return (
    <ChartCard title="Panggilan per agent" description="Diurutkan dari volume terbanyak · angka = total · % selesai langsung" legend={<><LegendItem color="bg-orange" label="Selesai langsung" /><LegendItem color="bg-purple" label="Butuh tiket" /></>}>
      {agents.length === 0 ? <p className="text-sm text-ink-soft">Belum ada data agent.</p> : (
        <div className="grid min-w-0 grid-cols-[minmax(60px,100px)_minmax(0,1fr)_auto] gap-2">
          <ul>{agents.map((row) => <li key={row.agent.id} className="flex h-[30px] items-center truncate text-[13px]" title={row.agent.name}>{row.agent.name}</li>)}</ul>
          <div className="min-w-0">
            <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 300, height }}>
              <BarChart data={data} layout="vertical" margin={{ top: 0, bottom: 0, left: 0, right: 0 }} barSize={16}>
                <XAxis type="number" domain={[0, max]} hide />
                <YAxis type="category" dataKey="id" hide />
                <Tooltip labelFormatter={(_, payload) => payload[0]?.payload?.name ?? ''} formatter={(value) => formatNumber(Number(value))} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="resolved" name="Selesai langsung" stackId="calls" fill="#ff8838" isAnimationActive={false} />
                <Bar dataKey="escalated" name="Butuh tiket" stackId="calls" fill="#9b83dc" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul>{agents.map((row) => <li key={row.agent.id} className="flex h-[30px] items-center whitespace-nowrap text-xs text-ink-soft tabular-nums" aria-label={`${row.agent.name}: ${row.resolved} selesai langsung, ${row.escalated} butuh tiket`}>{formatNumber(row.calls)} · {formatPercent(row.fcr)}</li>)}</ul>
        </div>
      )}
    </ChartCard>
  )
}
