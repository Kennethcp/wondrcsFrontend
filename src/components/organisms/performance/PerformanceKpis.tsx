import { formatNumber, formatPercent } from '../../../utilities/format'
import type { PerformanceSummary } from '../../../utilities/performance/performance'
import { formatClock } from '../../../utilities/time'
import { CheckCircleIcon, ClockIcon, EscalateIcon, PhoneIcon } from '../../atoms'
import { TrendKpiCard } from '../../molecules'

const LABELS = {
  team: { list: 'Ringkasan performa tim', calls: 'Total panggilan tim', resolved: 'Selesai langsung' },
  agent: { list: 'Ringkasan performa Anda', calls: 'Panggilan diterima', resolved: 'Selesai langsung (tanpa tiket)' },
} as const

/** The four KPI cards of a Performa page: the whole team (Supervisor) or the signed-in agent. */
export function PerformanceKpis({ report, scope = 'team' }: { report: PerformanceSummary; scope?: keyof typeof LABELS }) {
  const { totals, previous, deltas } = report
  const labels = LABELS[scope]
  return (
    <dl aria-label={labels.list} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TrendKpiCard
        icon={<PhoneIcon className="size-5" />}
        iconTone="orange"
        badge={deltas.calls}
        label={labels.calls}
        value={formatNumber(totals.calls)}
        caption={`vs. ${formatNumber(previous.calls)} ${previous.label}`}
      />
      <TrendKpiCard
        icon={<CheckCircleIcon className="size-5" />}
        iconTone="teal"
        badge={deltas.fcr}
        label={labels.resolved}
        value={`${formatNumber(totals.resolved)} · ${formatPercent(totals.fcr)}`}
        caption={`dari ${formatNumber(totals.calls)} panggilan`}
      />
      <TrendKpiCard
        icon={<EscalateIcon className="size-5" />}
        iconTone="red"
        badge={deltas.tickets}
        label="Butuh tiket"
        value={`${formatNumber(totals.escalated)} · ${formatPercent(totals.ticketShare)}`}
        caption="Tiket follow-up dibuat"
      />
      <TrendKpiCard
        icon={<ClockIcon className="size-5" />}
        iconTone="lime"
        badge={deltas.aht}
        label="Rata-rata durasi (AHT)"
        value={formatClock(totals.ahtSeconds)}
        caption="Rata-rata durasi per panggilan"
      />
    </dl>
  )
}
