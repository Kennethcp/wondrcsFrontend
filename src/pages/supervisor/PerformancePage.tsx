import { useState, type ReactNode } from 'react'
import { Button, Card, DownloadIcon } from '../../components/atoms'
import { SegmentedControl } from '../../components/molecules'
import {
  AgentRankingCard,
  CallOutcomeCard,
  CallsPerAgentCard,
  CallVolumeCard,
  CategoryBreakdownCard,
  FcrTrendCard,
  PerformanceKpis,
} from '../../components/organisms/performance'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { downloadCsv } from '../../lib/download'
import { buildTeamReport, MY_PERIODS, type TeamCall } from '../../lib/agentPerformance'
import { reportCsv } from '../../lib/performance'
import { compactDate, hourMinute } from '../../lib/time'
import type { PeriodKey, TeamAgent } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Performa Agent".
// Computed from every handled call (GET /api/calls) and the follow-up tickets
// that point at them (GET /api/tickets), like the agent's "Performa Saya".

const PERIOD_OPTIONS = (Object.keys(MY_PERIODS) as PeriodKey[]).map((key) => ({ value: key, label: MY_PERIODS[key].label }))

export function PerformancePage({
  calls,
  roster,
  loadedAt,
  partial = false,
  notice,
  notify,
}: {
  /** Handled calls since lib/myPerformance `reportSince`; undefined while loading. */
  calls: readonly TeamCall[] | undefined
  /** Agents known from the wallboard roster (names and employee codes). */
  roster: readonly TeamAgent[]
  loadedAt: number
  /** True when only the most recent part of the history could be read. */
  partial?: boolean
  notice?: ReactNode
  notify: (message: string) => void
}) {
  const [period, setPeriod] = useState<PeriodKey>('week')
  const report = calls ? buildTeamReport(period, loadedAt, calls, roster) : null

  return (
    <PageTemplate
      title="Performa agent"
      description={
        report
          ? `${report.agents.length} agent aktif · ${report.rangeLabel} · diperbarui ${hourMinute(loadedAt)}`
          : 'Ringkasan performa tim'
      }
      actions={
        <>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} label="Periode laporan" size="lg" />
          <Button
            size="md"
            className="h-11"
            disabled={!report}
            onClick={() => {
              if (!report) return
              downloadCsv(`performa-tim-${period}-${compactDate(loadedAt)}.csv`, reportCsv(report))
              notify('Laporan tim diunduh (CSV)')
            }}
          >
            <DownloadIcon className="size-4" />
            Unduh laporan tim
          </Button>
        </>
      }
    >
      {notice}
      {partial && (
        <p role="status" className="rounded-2xl bg-[#f4f8cf] px-5 py-3.5 text-sm leading-5 font-medium">
          Riwayat panggilan terlalu panjang untuk dimuat seluruhnya; angka periode terlama bisa lebih kecil dari sebenarnya.
        </p>
      )}
      {report && (
        <>
          <PerformanceKpis report={report} />
          {report.totals.calls === 0 ? (
            <Card className="items-center py-12 text-center">
              <p className="text-base font-semibold">Belum ada panggilan selesai pada periode ini</p>
              <p className="text-sm text-ink-soft">Grafik muncul setelah agent menyelesaikan panggilan {report.periodLabel.toLowerCase()}.</p>
            </Card>
          ) : (
            <>
              <SplitTemplate main={<CallsPerAgentCard report={report} />} aside={<CallOutcomeCard report={report} />} />
              <SplitTemplate
                main={<CallVolumeCard title={report.volume.title} buckets={report.volume.buckets} />}
                aside={<FcrTrendCard description={report.fcrTrend.description} points={report.fcrTrend.points} />}
              />
              <CategoryBreakdownCard report={report} variant="wide" />
              <AgentRankingCard report={report} />
            </>
          )}
        </>
      )}
    </PageTemplate>
  )
}
