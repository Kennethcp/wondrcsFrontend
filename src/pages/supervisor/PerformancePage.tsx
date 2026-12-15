import { useState } from 'react'
import { Button, DownloadIcon } from '../../components/atoms'
import { SegmentedControl } from '../../components/molecules'
import {
  AgentRankingCard,
  CallOutcomeCard,
  CallsPerAgentCard,
  CategoryBreakdownCard,
  PerformanceKpis,
  TeamTrendCard,
} from '../../components/organisms/performance'
import { PageTemplate, SplitTemplate } from '../../components/templates'
import { PERIODS, TEAM, TEAM_NAME } from '../../data/supervisorSample'
import { downloadCsv } from '../../lib/download'
import { buildReport, reportCsv } from '../../lib/performance'
import { compactDate, hourMinute } from '../../lib/time'
import type { PeriodKey } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Performa Agent".

const PERIOD_OPTIONS = (Object.keys(PERIODS) as PeriodKey[]).map((key) => ({
  value: key,
  label: PERIODS[key].label,
}))

export function PerformancePage({ notify }: { notify: (message: string) => void }) {
  const [period, setPeriod] = useState<PeriodKey>('week')
  // Figures refresh with the reporting job, not every second.
  const [generatedAt] = useState(() => Date.now())
  const report = buildReport(period, generatedAt)

  return (
    <PageTemplate
      title="Performa agent"
      description={`${TEAM_NAME} · ${TEAM.length} agent · ${report.rangeLabel} · diperbarui ${hourMinute(generatedAt)}`}
      actions={
        <>
          <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} label="Periode laporan" size="lg" />
          <Button
            size="md"
            className="h-11"
            onClick={() => {
              downloadCsv(`performa-tim-${period}-${compactDate(generatedAt)}.csv`, reportCsv(report))
              notify('Laporan tim diunduh (CSV)')
            }}
          >
            <DownloadIcon className="size-4" />
            Unduh laporan tim
          </Button>
        </>
      }
    >
      <PerformanceKpis report={report} />
      <SplitTemplate main={<CallsPerAgentCard report={report} />} aside={<CallOutcomeCard report={report} />} />
      <SplitTemplate main={<TeamTrendCard report={report} />} aside={<CategoryBreakdownCard report={report} />} />
      <AgentRankingCard report={report} />
    </PageTemplate>
  )
}
