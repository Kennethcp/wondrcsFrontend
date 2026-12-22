import type { ApiDashboardSnapshot } from '../../../api/types'
import { formatPercent } from '../../../utilities/format'
import type { FloorView } from '../../../utilities/supervisor'
import { formatClock } from '../../../utilities/time'
import { StatCard } from '../../molecules'

/** Active calls, today's missed/abandoned rates, AHT and available agents. */
export function FloorKpis({
  views,
  today,
  activeCalls,
}: {
  views: FloorView[]
  today: ApiDashboardSnapshot['today']
  activeCalls: number
}) {
  const available = views.filter((v) => v.status === 'AVAILABLE')
  const longestIdle = available.reduce((max, v) => Math.max(max, v.seconds ?? 0), 0)
  const missedRate = today.total ? today.missed / today.total : 0

  return (
    <dl aria-label="Ringkasan lantai" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      <StatCard label="Panggilan aktif" value={activeCalls} caption={`${today.total} panggilan hari ini`} />
      <StatCard label="Missed rate" value={formatPercent(missedRate, 1)} caption={`${today.missed} dari ${today.total} hari ini`} />
      <StatCard
        label="Abandoned rate"
        value={formatPercent(today.abandonedRatePct / 100, 1)}
        caption={`${today.cancelled} dibatalkan penelepon`}
      />
      <StatCard
        label="AHT"
        value={today.averageHandleSec === null ? '—' : formatClock(Math.round(today.averageHandleSec))}
        caption={`${today.ended} panggilan selesai`}
      />
      <StatCard
        label="Agent tersedia"
        value={`${available.length} / ${views.length}`}
        caption={available.length ? `Longest-idle ${formatClock(longestIdle)}` : 'Tidak ada agent idle'}
      />
    </dl>
  )
}
