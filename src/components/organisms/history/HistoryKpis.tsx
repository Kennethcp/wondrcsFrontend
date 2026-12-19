import { summarizeTodayCalls } from '../../../utilities/agentHistory'
import type { CallRecord } from '../../../types'
import { KpiTile } from '../../molecules'

/** Today's call figures above the history list. */
export function HistoryKpis({ history, now }: { history: CallRecord[]; now: number }) {
  const today = summarizeTodayCalls(history, now)

  return (
    <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      <KpiTile variant="card" label="Panggilan hari ini" value={String(today.total)} />
      <KpiTile variant="card" label="Selesai" value={String(today.completed)} />
      <KpiTile variant="card" label="Terlewat" value={String(today.missed)} />
      <KpiTile variant="card" label="Gagal" value={String(today.failed)} />
      <KpiTile variant="card" label="Dibatalkan" value={String(today.cancelled)} />
      <KpiTile variant="card" label="Rata-rata durasi" value={today.aht} />
    </dl>
  )
}
