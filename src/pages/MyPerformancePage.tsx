import type { ReactNode } from 'react'
import { Button, Card, DownloadIcon } from '../components/atoms'
import { SegmentedControl } from '../components/molecules'
import { CallOutcomeCard, CallVolumeCard, CategoryBreakdownCard, FcrTrendCard, PerformanceKpis } from '../components/organisms/performance'
import { PageTemplate, SplitTemplate } from '../components/templates'
import { downloadCsv } from '../utilities/download'
import { buildMyReport, myReportCsv, MY_PERIODS } from '../utilities/performance/agentPerformance'
import type { ApiPerformanceReport } from '../api/types'
import type { PeriodKey } from '../types'

// Built from Dashboard - Copy.figcraft › "Agent – Performa Saya".
// Figures come from GET /api/staff/me/performance (utilities/performance/agentPerformance.ts).

const PERIOD_OPTIONS = (Object.keys(MY_PERIODS) as PeriodKey[]).map((key) => ({ value: key, label: MY_PERIODS[key].label }))

/** "Performa Saya": the signed-in agent's own calls, outcomes and trend. */
export function MyPerformancePage({
  agent,
  data,
  period,
  onPeriodChange,
  notice,
  notify,
}: {
  agent: { name: string; id: string }
  /** The backend's report for `period`; undefined while loading. */
  data: ApiPerformanceReport | undefined
  period: PeriodKey
  onPeriodChange: (period: PeriodKey) => void
  /** Loading / error line. */
  notice?: ReactNode
  notify: (message: string) => void
}) {
  const report = data ? buildMyReport(data) : null

  return (
    <PageTemplate
      title="Performa Saya"
      description={
        report ? `Ringkasan panggilan Anda · ${report.rangeLabel} · diperbarui ${report.updatedLabel}` : 'Ringkasan panggilan Anda'
      }
      actions={
        <>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={onPeriodChange} label="Periode laporan" size="lg" tone="white" />
          <Button
            size="md"
            className="h-11"
            disabled={!report}
            onClick={() => {
              if (!report) return
              downloadCsv(`performa-${agent.id}-${period}-${report.fileDate}.csv`, myReportCsv(report, agent))
              notify('Laporan performa diunduh (CSV)')
            }}
          >
            <DownloadIcon className="size-4" />
            Unduh laporan
          </Button>
        </>
      }
    >
      {notice}
      {report && (
        <>
          <PerformanceKpis report={report} scope="agent" />
          {report.totals.calls === 0 ? (
            <Card className="items-center py-12 text-center">
              <p className="text-base font-semibold">Belum ada panggilan pada periode ini</p>
              <p className="text-sm text-ink-soft">Grafik akan muncul setelah Anda menyelesaikan panggilan {report.periodLabel.toLowerCase()}.</p>
            </Card>
          ) : (
            <>
              <SplitTemplate
                main={<CallVolumeCard title={report.volume.title} buckets={report.volume.buckets} />}
                aside={<CallOutcomeCard report={report} />}
              />
              <SplitTemplate
                main={<CategoryBreakdownCard report={report} variant="wide" />}
                aside={<FcrTrendCard description={report.fcrTrend.description} points={report.fcrTrend.points} />}
              />
            </>
          )}
        </>
      )}
    </PageTemplate>
  )
}
