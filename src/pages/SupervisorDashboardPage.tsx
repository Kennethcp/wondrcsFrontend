import { lazy, Suspense, useState } from 'react'
import { supervisorRoutes, useWorkspacePage } from '../utilities/routing/workspaceRoutes'
import { useWorkspaceSearch } from '../hooks/useWorkspaceSearch'
import { usePerformanceData } from '../hooks/usePerformanceData'
import type { PeriodKey } from '../types'
import { useWorkspacePreferencesStore } from '../stores/workspacePreferencesStore'
import { person } from '../utilities/people'
import { LoadingSkeleton, ResourceNotice, Toast } from '../components/molecules'
import { SupervisorHeader, type SupervisorNavItem } from '../components/organisms/supervisor'
import { ConsoleTemplate } from '../components/templates'
import { useDashboardAlerts } from '../hooks/useDashboardAlerts'
import { useFraudHistory } from '../hooks/useFraudHistory'
import { SupervisorHistoryPage } from './supervisor/SupervisorHistoryPage'
import { QaRecordingPage } from './supervisor/QaRecordingPage'
import { useNow } from '../hooks/useNow'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { toQueuedCalls } from '../api/mappers'
import { slaBreaches } from '../utilities/supervisor'
import { FraudWatchlistPage } from './supervisor/FraudWatchlistPage'
import { TicketSlaPage } from './supervisor/TicketSlaPage'
import { WallboardPage } from './supervisor/WallboardPage'

const PerformancePage = lazy(() => import('./supervisor/PerformancePage').then((module) => ({ default: module.PerformancePage })))

/** Signed-in Supervisor Dashboard: loads the backend data and picks the page to show. */
export function SupervisorDashboardPage({ name, token, onSignOut }: { name: string; token: string; onSignOut: () => void }) {
  const [page] = useWorkspacePage<SupervisorNavItem>(supervisorRoutes, 'Wallboard')
  const stream = useDashboardAlerts(token)
  const fraud = useFraudHistory(page === 'Fraud Watchlist')
  const url = useWorkspaceSearch()
  const outcome = url.option('outcome', ['ISSUES', 'MISSED', 'FAILED'], '')
  const live = useSupervisorLive(page, Boolean(outcome))
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 2800)
  }

  const preferredPeriod = useWorkspacePreferencesStore((state) => state.reportPeriod.SUPERVISOR)
  const performancePeriod = url.option<PeriodKey>('period', ['today', 'week', 'month'], preferredPeriod)
  const setReportPeriod = useWorkspacePreferencesStore((state) => state.setReportPeriod)
  const setPerformancePeriod = (period: PeriodKey) => { setReportPeriod('SUPERVISOR', period); url.update({ period }) }
  const performance = usePerformanceData(page === 'Performa', performancePeriod, now)

  const snap = live.snapshot.data
  const queue = snap ? toQueuedCalls(snap.snapshot, snap.receivedAt) : []
  const hasAlerts = Boolean(snap?.snapshot.queue.emergencySlaBreached) || slaBreaches(queue, now).length > 0

  let content
  if (page === 'Performa') {
    content = (
      <Suspense fallback={<LoadingSkeleton message="Memuat halaman performa…" layout="chart" />}><PerformancePage
        period={performancePeriod}
        onPeriodChange={setPerformancePeriod}
        calls={performance.data?.calls}
        roster={(snap?.snapshot.agents.roster ?? []).map((agent) => person(agent.id, agent.fullName, agent.employeeCode))}
        loadedAt={performance.data?.loadedAt ?? now}
        partial={performance.data?.partial}
        notice={<ResourceNotice resource={performance} what="data performa tim" layout="chart" />}
        notify={notify}
      /></Suspense>
    )
  } else if (page === 'Riwayat') content = <SupervisorHistoryPage now={now} roster={snap?.snapshot.agents.roster ?? []} recovery={live.callbacks} />
  else if (page === 'Fraud Watchlist') content = <FraudWatchlistPage stream={stream} history={fraud} />
  else if (page === 'Tiket & SLA') content = <TicketSlaPage live={live} now={now} notify={notify} />
  else if (page === 'QA & Rekaman') content = <QaRecordingPage notify={notify} />
  else content = <WallboardPage canCancel live={live} queue={queue} now={now} notify={notify} />

  return (
    <ConsoleTemplate
      header={
        <SupervisorHeader name={name} hasNotifications={hasAlerts} onSignOut={onSignOut} />
      }
      overlays={<Toast message={notice} />}
    >
      {content}
    </ConsoleTemplate>
  )
}
