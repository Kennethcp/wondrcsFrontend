import type { ReactNode } from 'react'
import { Button, Card, DownloadIcon } from '../components/atoms'
import { SegmentedControl } from '../components/molecules'
import { CallOutcomeCard, CallVolumeCard, CategoryBreakdownCard, FcrTrendCard, PerformanceKpis } from '../components/organisms/performance'
import { PageTemplate, SplitTemplate } from '../components/templates'
import { downloadCsv } from '../utilities/download'
import { buildMyReport, myReportCsv, MY_PERIODS, type HandledCall } from '../utilities/performance/agentPerformance'
import { hourMinute } from '../utilities/time'
import { compactDate } from '../utilities/date'
import type { PeriodKey } from '../types'

// Built from Dashboard - Copy.figcraft › "Agent – Performa Saya".
// Figures are computed from the agent's calls and their follow-up tickets (utilities/performance/agentPerformance.ts).

const PERIOD_OPTIONS = (Object.keys(MY_PERIODS) as PeriodKey[]).map((key) => ({ value: key, label: MY_PERIODS[key].label }))

/** "Performa Saya": the signed-in agent's own calls, outcomes and trend. */
export function MyPerformancePage({
  agent,
  calls,
  period,
  onPeriodChange,
  loadedAt,
  partial = false,
  notice,
  notify,
}: {
  agent: { name: string; id: string }
  /** Calls the agent handled for the selected reporting window; undefined while loading. */
  calls: readonly HandledCall[] | undefined
  period: PeriodKey
  onPeriodChange: (period: PeriodKey) => void
  /** When `calls` was loaded. */
  loadedAt: number
  /** True when only the most recent part of the history could be read. */
  partial?: boolean
  /** Loading / error line. */
  notice?: ReactNode
  notify: (message: string) => void
}) {
  const report = calls ? buildMyReport(period, loadedAt, calls) : null

  return (
    <PageTemplate
      title="Performa Saya"
      description={
        report ? `Ringkasan panggilan Anda · ${report.rangeLabel} · diperbarui ${hourMinute(loadedAt)}` : 'Ringkasan panggilan Anda'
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
              downloadCsv(`performa-${agent.id}-${period}-${compactDate(loadedAt)}.csv`, myReportCsv(report, agent))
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
      {partial && (
        <p role="status" className="rounded-2xl bg-[#f4f8cf] px-5 py-3.5 text-sm leading-5 font-medium">
          Riwayat panggilan terlalu panjang untuk dimuat seluruhnya; angka periode terlama bisa lebih kecil dari sebenarnya.
        </p>
      )}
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
