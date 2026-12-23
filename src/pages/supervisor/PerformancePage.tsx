import type { ReactNode } from 'react'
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
import { downloadCsv } from '../../utilities/download'
import { buildTeamReport, MY_PERIODS } from '../../utilities/performance/agentPerformance'
import { reportCsv } from '../../utilities/performance/performance'
import type { ApiTeamPerformanceReport } from '../../api/types'
import type { PeriodKey } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Performa Agent".
// Figures come from GET /api/dashboard/performance (utilities/performance/agentPerformance.ts).

const PERIOD_OPTIONS = (Object.keys(MY_PERIODS) as PeriodKey[]).map((key) => ({ value: key, label: MY_PERIODS[key].label }))

export function PerformancePage({
  data,
  period,
  onPeriodChange,
  notice,
  notify,
}: {
  /** The backend's report for `period`; undefined while loading. */
  data: ApiTeamPerformanceReport | undefined
  period: PeriodKey
  onPeriodChange: (period: PeriodKey) => void
  notice?: ReactNode
  notify: (message: string) => void
}) {
  const report = data ? buildTeamReport(data) : null

  return (
    <PageTemplate
      title="Performa agent"
      description={
        report
          ? `${report.agents.length} agent aktif · ${report.rangeLabel} · diperbarui ${report.updatedLabel}`
          : 'Ringkasan performa tim'
      }
      actions={
        <>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={onPeriodChange} label="Periode laporan" size="lg" />
          <Button
            size="md"
            className="h-11"
            disabled={!report}
            onClick={() => {
              if (!report) return
              downloadCsv(`performa-tim-${period}-${report.fileDate}.csv`, reportCsv(report))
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
