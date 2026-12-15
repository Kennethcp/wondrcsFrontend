import { formatClock, isSameDay } from '../../../lib/time'
import type { CallRecord } from '../../../types'
import { KpiTile } from '../../molecules'

/** Today's call figures above the history list. */
export function HistoryKpis({ history, now }: { history: CallRecord[]; now: number }) {
  const today = history.filter((c) => isSameDay(c.at, now))
  const completed = today.filter((c) => c.outcome === 'COMPLETED')
  const avg = completed.length ? completed.reduce((sum, c) => sum + c.durationSeconds, 0) / completed.length : 0

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiTile variant="card" label="Panggilan hari ini" value={String(today.length)} />
      <KpiTile variant="card" label="Selesai" value={String(completed.length)} />
      <KpiTile variant="card" label="Terlewat / terputus" value={String(today.length - completed.length)} />
      <KpiTile variant="card" label="Rata-rata durasi" value={formatClock(avg)} />
    </dl>
  )
}
