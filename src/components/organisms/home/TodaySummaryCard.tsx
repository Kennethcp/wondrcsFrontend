import { Card, Heading } from '../../atoms'
import { KpiTile } from '../../molecules'

/** `rating` is left out while there is no CSAT endpoint. */
export type TodaySummary = { completed: number; aht: string; rating?: string; ticketsCreated: number }

/** `caption` is the date the figures are for (there is no shift endpoint). */
export function TodaySummaryCard({ summary, caption }: { summary: TodaySummary; caption: string }) {
  return (
    <Card className="gap-4" labelledBy="home-today">
      <div className="flex items-center justify-between gap-2">
        <Heading id="home-today">Hari ini</Heading>
        <span className="text-xs leading-4 text-ink-soft">{caption}</span>
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-3">
        <KpiTile label="Panggilan selesai" value={String(summary.completed)} />
        <KpiTile label="AHT" value={summary.aht} />
        {summary.rating !== undefined && <KpiTile label="Rating rata-rata" value={summary.rating} />}
        <div className={summary.rating === undefined ? 'col-span-2 grid' : 'grid'}>
          <KpiTile label="Tiket dibuat" value={String(summary.ticketsCreated)} />
        </div>
      </dl>
    </Card>
  )
}
