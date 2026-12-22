import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { FcrPoint } from '../../../utilities/performance/agentPerformance'
import { ChartCard } from '../../molecules'

/** % resolved on the call over the last four periods; the current one is emphasised. */
export function FcrTrendCard({ description, points }: { description: string; points: FcrPoint[] }) {
  const gradient = useId()
  const values = points.map((point) => point.pct)
  const step = Math.max(...values) - Math.min(...values) > 40 ? 25 : 10
  const low = points.length ? Math.max(0, Math.floor((Math.min(...values) - 5) / step) * step) : 0
  const high = points.length ? Math.min(100, Math.ceil((Math.max(...values) + 5) / step) * step) : 100
  const ticks = Array.from({ length: (high - low) / step + 1 }, (_, index) => low + index * step)
  return (
    <ChartCard title="Tren selesai langsung" description={description}>
      <div className="min-w-0">
        <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 360, height: 280 }}>
          <AreaChart data={points} margin={{ top: 22, right: 20, bottom: 0, left: 0 }}>
            <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff8838" stopOpacity={0.22} /><stop offset="1" stopColor="#ff8838" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="#efefef" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5a5a5a' }} tickLine={false} axisLine={false} padding={{ left: 10, right: 10 }} />
            <YAxis domain={[low, high]} ticks={ticks} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 12, fill: '#5a5a5a' }} width={38} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => `${Number(value).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
            <Area type="linear" dataKey="pct" name="Selesai langsung" stroke="#ff8838" strokeWidth={2} fill={`url(#${gradient})`} baseValue={low} isAnimationActive={false} dot={({ cx, cy, index }) => <circle key={index} cx={cx} cy={cy} r={index === points.length - 1 ? 5 : 4} fill={index === points.length - 1 ? '#ff8838' : '#fff'} stroke={index === points.length - 1 ? '#fff' : '#ff8838'} strokeWidth={2} />} activeDot={{ r: 6 }}>
              <LabelList dataKey="pct" position="top" formatter={(value) => `${Math.round(Number(value))}%`} fill="#1c1c1c" fontSize={12} />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
        <ul className="sr-only">{points.map((point) => <li key={point.label}>{Math.round(point.pct)}% selesai langsung · {point.label}</li>)}</ul>
      </div>
    </ChartCard>
  )
}
