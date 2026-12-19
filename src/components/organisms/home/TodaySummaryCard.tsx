import { Card, Heading } from '../../atoms'
import { KpiTile } from '../../molecules'

export type TodaySummary = { total: number; completed: number; aht: string; ticketsCreated: number | null; ticketsPartial?: boolean }

export function TodaySummaryCard({ summary, shift }: { summary: TodaySummary; shift: string }) {
  return (
    <Card className="gap-4" labelledBy="home-today">
      <div className="flex items-center justify-between gap-2">
        <Heading id="home-today">Hari ini</Heading>
        <span className="text-xs leading-4 text-ink-soft">{shift}</span>
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-3">
        <KpiTile label="Total panggilan" value={String(summary.total)} />
        <KpiTile label="Panggilan selesai" value={String(summary.completed)} />
        <KpiTile label="AHT" value={summary.aht} />
        <KpiTile label="Tiket dibuat" value={summary.ticketsCreated === null ? '…' : `${summary.ticketsPartial ? '≥' : ''}${summary.ticketsCreated}`} />
      </dl>
    </Card>
  )
}
