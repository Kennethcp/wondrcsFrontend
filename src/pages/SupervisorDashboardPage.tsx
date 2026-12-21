import { useState } from 'react'
import { supervisorRoutes, useWorkspacePage } from '../lib/workspaceRoutes'
import { usePerformanceData } from '../hooks/usePerformanceData'
import type { PeriodKey } from '../types'
import { person } from '../utilities/people'
import { PerformancePage } from './supervisor/PerformancePage'
import { Ticker } from '../components/atoms'
import { ResourceNotice, ToastOutlet } from '../components/molecules'
import { SupervisorHeader, type SupervisorNavItem } from '../components/organisms/supervisor'
import { ConsoleTemplate } from '../components/templates'
import { useDashboardAlerts } from '../hooks/useDashboardAlerts'
import { SupervisorHistoryPage } from './supervisor/SupervisorHistoryPage'
import { QaRecordingPage } from './supervisor/QaRecordingPage'
import { useNow } from '../stores/clockStore'
import { useAuthStore } from '../stores/authStore'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { toQueuedCalls } from '../api/mappers'
import { slaBreaches } from '../lib/supervisor'
import { FraudWatchlistPage } from './supervisor/FraudWatchlistPage'
import { RecoveryPage } from './supervisor/RecoveryPage'
import { TicketSlaPage } from './supervisor/TicketSlaPage'
import { WallboardPage } from './supervisor/WallboardPage'

/** Signed-in Supervisor Dashboard: loads the backend data and picks the page to show. */
export function SupervisorDashboardPage() {
  const name = useAuthStore((state) => state.staff?.fullName ?? '')
  const signOut = useAuthStore((state) => state.signOut)
  const [page, setPage] = useWorkspacePage<SupervisorNavItem>(supervisorRoutes, 'Wallboard')
  const stream = useDashboardAlerts()
  const live = useSupervisorLive(page)
  // Performance and history need the date only; the live pages (wallboard, SLA) and the alert
  // dot in the header tick every second inside <Ticker>.
  const now = useNow(60_000)

  const [performancePeriod, setPerformancePeriod] = useState<PeriodKey>('week')
  const performance = usePerformanceData(page === 'Performa', performancePeriod, now)

  const snap = live.snapshot.data
  const queue = snap ? toQueuedCalls(snap.snapshot, snap.receivedAt) : []
  const hasAlertsAt = (tick: number) => Boolean(snap?.snapshot.queue.emergencySlaBreached) || slaBreaches(queue, tick).length > 0

  let content
  if (page === 'Performa') {
    content = (
      <PerformancePage
        period={performancePeriod}
        onPeriodChange={setPerformancePeriod}
        calls={performance.data?.calls}
        roster={(snap?.snapshot.agents.roster ?? []).map((agent) => person(agent.id, agent.fullName, agent.employeeCode))}
        loadedAt={performance.data?.loadedAt ?? now}
        partial={performance.data?.partial}
        notice={<ResourceNotice resource={performance} what="data performa tim" />}
      />
    )
  } else if (page === 'Riwayat') content = <SupervisorHistoryPage now={now} roster={snap?.snapshot.agents.roster ?? []} />
  else if (page === 'Fraud Watchlist') content = <FraudWatchlistPage stream={stream} />
  else if (page === 'Recovery') content = <RecoveryPage live={live} />
  else if (page === 'Tiket & SLA') content = <Ticker>{(tick) => <TicketSlaPage live={live} now={tick} />}</Ticker>
  else if (page === 'QA & Rekaman') content = <QaRecordingPage />
  else content = <Ticker>{(tick) => <WallboardPage canCancel live={live} queue={queue} now={tick} />}</Ticker>

  return (
    <ConsoleTemplate
      header={
        <Ticker>{(tick) => (
          <SupervisorHeader active={page} onNavigate={setPage} name={name} hasNotifications={hasAlertsAt(tick)} onSignOut={signOut} />
        )}</Ticker>
      }
      overlays={<ToastOutlet />}
    >
      {content}
    </ConsoleTemplate>
  )
}
