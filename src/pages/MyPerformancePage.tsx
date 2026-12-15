import { useState } from 'react'
import { Button, DownloadIcon } from '../components/atoms'
import { SegmentedControl } from '../components/molecules'
import { CallOutcomeCard, CallVolumeCard, CategoryBreakdownCard, FcrTrendCard, PerformanceKpis } from '../components/organisms/performance'
import { PageTemplate, SplitTemplate } from '../components/templates'
import { MY_PERIODS } from '../data/agentPerformanceSample'
import { downloadCsv } from '../lib/download'
import { buildMyReport, myReportCsv, type SessionCall } from '../lib/myPerformance'
import { compactDate, hourMinute } from '../lib/time'
import type { PeriodKey } from '../types'

// Built from Dashboard - Copy.figcraft › "Agent – Performa Saya".

const PERIOD_OPTIONS = (Object.keys(MY_PERIODS) as PeriodKey[]).map((key) => ({ value: key, label: MY_PERIODS[key].label }))

/** "Performa Saya": the signed-in agent's own calls, outcomes and trend. */
export function MyPerformancePage({
  agent,
  session,
  notify,
}: {
  agent: { name: string; id: string }
  /** Calls finished in this console session, added on top of the reporting snapshot. */
  session: SessionCall[]
  notify: (message: string) => void
}) {
  const [period, setPeriod] = useState<PeriodKey>('week')
  // Figures refresh with the reporting job, not every second.
  const [generatedAt] = useState(() => Date.now())
  const report = buildMyReport(period, generatedAt, session)

  return (
    <PageTemplate
      title="Performa Saya"
      description={`Ringkasan panggilan Anda · ${report.rangeLabel} · diperbarui ${hourMinute(generatedAt)}`}
      actions={
        <>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} label="Periode laporan" size="lg" tone="white" />
          <Button
            size="md"
            className="h-11"
            onClick={() => {
              downloadCsv(`performa-${agent.id}-${period}-${compactDate(generatedAt)}.csv`, myReportCsv(report, agent))
              notify('Laporan performa diunduh (CSV)')
            }}
          >
            <DownloadIcon className="size-4" />
            Unduh laporan
          </Button>
        </>
      }
    >
      <PerformanceKpis report={report} scope="agent" />
      <SplitTemplate
        main={<CallVolumeCard title={report.volume.title} buckets={report.volume.buckets} />}
        aside={<CallOutcomeCard report={report} />}
      />
      <SplitTemplate
        main={<CategoryBreakdownCard report={report} variant="wide" />}
        aside={<FcrTrendCard description={report.fcrTrend.description} points={report.fcrTrend.points} />}
      />
    </PageTemplate>
  )
}
