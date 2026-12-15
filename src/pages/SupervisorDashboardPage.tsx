import { useState } from 'react'
import { listCallsSince, listTicketedCalls } from '../api/endpoints'
import { errorMessage } from '../api/http'
import { toHandledCall, toQueuedCalls } from '../api/mappers'
import type { ApiStaff } from '../api/types'
import { DataNotice, Toast } from '../components/molecules'
import { SupervisorHeader, type SupervisorNavItem } from '../components/organisms/supervisor'
import { ConsoleTemplate } from '../components/templates'
import { useNow } from '../hooks/useNow'
import { useResource } from '../hooks/useResource'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { reportSince } from '../lib/myPerformance'
import { person } from '../lib/people'
import { slaBreaches } from '../lib/supervisor'
import { FraudWatchlistPage } from './supervisor/FraudWatchlistPage'
import { PerformancePage } from './supervisor/PerformancePage'
import { QaRecordingPage } from './supervisor/QaRecordingPage'
import { RecoveryPage } from './supervisor/RecoveryPage'
import { TicketSlaPage } from './supervisor/TicketSlaPage'
import { WallboardPage } from './supervisor/WallboardPage'

/** Pages of 100 calls read for the team report (several months of a small team). */
const PERFORMANCE_MAX_PAGES = 30

/** Signed-in Supervisor Dashboard: loads the backend data and picks the page to show. */
export function SupervisorDashboardPage({ staff, onSignOut }: { staff: ApiStaff; onSignOut: () => void }) {
  const live = useSupervisorLive()
  const [page, setPage] = useState<SupervisorNavItem>('Wallboard')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 3500)
  }

  // Loaded when "Performa" opens: every handled call since the oldest month on the trend chart.
  const performance = useResource(page === 'Performa' ? 'team-performance' : null, async (signal) => {
    const loadedAt = Date.now()
    const [handled, ticketed] = await Promise.all([
      listCallsSince(reportSince(loadedAt), signal, PERFORMANCE_MAX_PAGES, (c) => c.status === 'ENDED' && c.agentId !== null),
      listTicketedCalls(signal),
    ])
    return {
      loadedAt,
      calls: handled.calls.map((c) => ({ ...toHandledCall(c, ticketed.uuids), agentId: String(c.agentId) })),
      partial: !handled.complete || !ticketed.complete,
    }
  })

  const snap = live.snapshot.data
  const queue = snap ? toQueuedCalls(snap.snapshot, snap.receivedAt) : []
  const hasAlerts = Boolean(snap?.snapshot.queue.emergencySlaBreached) || slaBreaches(queue, now).length > 0 || live.alerts.length > 0
  const roster = (snap?.snapshot.agents.roster ?? []).map((r) => person(r.id, r.fullName, r.employeeCode))

  let content
  if (page === 'Performa') {
    content = (
      <PerformancePage
        calls={performance.data?.calls}
        roster={roster}
        loadedAt={performance.data?.loadedAt ?? now}
        partial={performance.data?.partial}
        notice={
          <DataNotice
            loading={performance.loading}
            error={performance.error ? errorMessage(performance.error) : null}
            onRetry={performance.reload}
            what="data performa tim"
          />
        }
        notify={notify}
      />
    )
  } else if (page === 'Fraud Watchlist') content = <FraudWatchlistPage live={live} now={now} />
  else if (page === 'Recovery') content = <RecoveryPage live={live} />
  else if (page === 'Tiket & SLA') content = <TicketSlaPage live={live} now={now} notify={notify} />
  else if (page === 'QA & Rekaman') content = <QaRecordingPage notify={notify} />
  else content = <WallboardPage live={live} queue={queue} now={now} notify={notify} />

  return (
    <ConsoleTemplate
      header={
        <SupervisorHeader active={page} onNavigate={setPage} name={staff.fullName} hasNotifications={hasAlerts} onSignOut={onSignOut} />
      }
      overlays={<Toast message={notice} />}
    >
      {content}
    </ConsoleTemplate>
  )
}
