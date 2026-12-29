import { Card, Heading } from '../../atoms'
import { KpiTile, LoadingSkeleton } from '../../molecules'

export type TodaySummary = { total: number; completed: number; aht: string; ticketsCreated: number | null; ticketsPartial?: boolean }

export function TodaySummaryCard({ summary, shift, historyLoading = false, historyError = false }: { summary: TodaySummary; shift: string; historyLoading?: boolean; historyError?: boolean }) {
  return (
    <Card className="gap-4" labelledBy="home-today">
      <div className="flex items-center justify-between gap-2">
        <Heading id="home-today">Hari ini</Heading>
        <span className="text-xs leading-4 text-ink-soft">{shift}</span>
      </div>
      {historyLoading ? <LoadingSkeleton message="Memuat ringkasan panggilan…" layout="cards" /> : <dl className="grid flex-1 grid-cols-2 gap-3">
        <KpiTile label="Total panggilan" value={historyError ? '—' : String(summary.total)} />
        <KpiTile label="Panggilan selesai" value={historyError ? '—' : String(summary.completed)} />
        <KpiTile label="Rata-rata durasi" value={historyError ? '—' : summary.aht} />
        <KpiTile label="Tiket baru saya" value={summary.ticketsCreated === null ? '…' : `${summary.ticketsPartial ? '≥' : ''}${summary.ticketsCreated}`} />
      </dl>}
    </Card>
  )
}
