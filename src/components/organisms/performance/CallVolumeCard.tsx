import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber, niceStep } from '../../../utilities/format'
import type { VolumeBucket } from '../../../utilities/performance/agentPerformance'
import { ChartCard, LegendItem } from '../../molecules'

const TICKS = 3

/** Calls per reporting bucket, split into directly resolved calls and calls requiring tickets. */
export function CallVolumeCard({ title, buckets, labels = { resolved: 'Selesai langsung', other: 'Butuh tiket' } }: {
  title: string
  buckets: VolumeBucket[]
  labels?: { resolved: string; other: string }
}) {
  const step = niceStep(Math.max(1, ...buckets.map((bucket) => bucket.calls)) / TICKS)
  const max = step * TICKS
  const ticks = Array.from({ length: TICKS + 1 }, (_, index) => index * step)
  // Place totals on the top-most nonzero segment, including fully resolved buckets.
  const data = buckets.map((bucket) => ({ ...bucket, resolvedTotal: bucket.escalated === 0 && bucket.calls ? formatNumber(bucket.calls) : '', escalatedTotal: bucket.escalated ? formatNumber(bucket.calls) : '' }))
  return (
    <ChartCard title={title} description={`${labels.resolved} dan ${labels.other} · ${buckets[0]?.label}–${buckets.at(-1)?.label}`} legend={<><LegendItem color="bg-orange" label={labels.resolved} /><LegendItem color="bg-purple" label={labels.other} /></>}>
      <div className="min-w-0" aria-label={title}>
        <ResponsiveContainer width="100%" height={260} initialDimension={{ width: 480, height: 260 }}>
          <BarChart data={data} margin={{ top: 22, right: 8, bottom: 0, left: 0 }} barCategoryGap="38%" maxBarSize={40}>
            <CartesianGrid vertical={false} stroke="#efefef" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5a5a5a' }} tickLine={false} axisLine={{ stroke: '#d4d4d4' }} interval="preserveStartEnd" />
            <YAxis domain={[0, max]} ticks={ticks} tickFormatter={formatNumber} tick={{ fontSize: 12, fill: '#5a5a5a' }} tickLine={false} axisLine={false} width={40} />
            <Tooltip formatter={(value) => formatNumber(Number(value))} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
            <Bar dataKey="resolved" name={labels.resolved} stackId="calls" fill="#ff8838" isAnimationActive={false}>
              <LabelList dataKey="resolvedTotal" position="top" fill="#1c1c1c" fontSize={12} />
            </Bar>
            <Bar dataKey="escalated" name={labels.other} stackId="calls" fill="#9b83dc" radius={[5, 5, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="escalatedTotal" position="top" fill="#1c1c1c" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <ul className="sr-only">{buckets.map((bucket) => <li key={bucket.label}>{bucket.label}: {bucket.calls} panggilan, {bucket.resolved} {labels.resolved}, {bucket.escalated} {labels.other}</li>)}</ul>
      </div>
    </ChartCard>
  )
}
