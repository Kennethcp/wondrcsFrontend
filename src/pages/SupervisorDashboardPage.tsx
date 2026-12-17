import { useState } from 'react'
import { supervisorRoutes, useWorkspacePage } from '../lib/workspaceRoutes'
import { listCallsSince, listTicketedCalls } from '../api/endpoints'
import { usePrefetchedResource } from '../hooks/useResource'
import { reportSince } from '../lib/agentPerformance'
import { person } from '../lib/people'
import { PerformancePage } from './supervisor/PerformancePage'
import { ResourceNotice, Toast } from '../components/molecules'
import { SupervisorHeader, type SupervisorNavItem } from '../components/organisms/supervisor'
import { ConsoleTemplate } from '../components/templates'
import { useDashboardAlerts } from '../hooks/useDashboardAlerts'
import { QaRecordingPage } from './supervisor/QaRecordingPage'
import { useNow } from '../hooks/useNow'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { toQueuedCalls } from '../api/mappers'
import { slaBreaches } from '../lib/supervisor'
import { FraudWatchlistPage } from './supervisor/FraudWatchlistPage'
import { RecoveryPage } from './supervisor/RecoveryPage'
import { TicketSlaPage } from './supervisor/TicketSlaPage'
import { WallboardPage } from './supervisor/WallboardPage'

/** Signed-in Supervisor Dashboard: loads the backend data and picks the page to show. */
export function SupervisorDashboardPage({ name, token, onSignOut }: { name: string; token: string; onSignOut: () => void }) {
  const stream = useDashboardAlerts(token)
  const live = useSupervisorLive()
  const [page, setPage] = useWorkspacePage<SupervisorNavItem>(supervisorRoutes, 'Wallboard')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 2800)
  }

  // Loaded in the background soon after sign-in: it reads up to 4 months of the team's calls.
  const performance = usePrefetchedResource('team-performance', page === 'Performa', async (signal) => {
    const loadedAt = Date.now()
    const [history, tickets] = await Promise.all([
      listCallsSince(reportSince(loadedAt), signal, 30, (call) => call.status === 'ENDED' && call.agentId !== null),
      listTicketedCalls(signal),
    ])
    return {
      loadedAt,
      partial: !history.complete || !tickets.complete,
      calls: history.calls.map((call) => ({
        agentId: String(call.agentId),
        at: Date.parse(call.answeredAt ?? call.queuedAt),
        category: call.callReason,
        durationSeconds: call.durationSec ?? 0,
        needsTicket: tickets.uuids.has(call.uuid),
      })),
    }
  })

  const snap = live.snapshot.data
  const queue = snap ? toQueuedCalls(snap.snapshot, snap.receivedAt) : []
  const hasAlerts = Boolean(snap?.snapshot.queue.emergencySlaBreached) || slaBreaches(queue, now).length > 0

  let content
  if (page === 'Performa') {
    content = (
      <PerformancePage
        calls={performance.data?.calls}
        roster={(snap?.snapshot.agents.roster ?? []).map((agent) => person(agent.id, agent.fullName, agent.employeeCode))}
        loadedAt={performance.data?.loadedAt ?? now}
        partial={performance.data?.partial}
        notice={<ResourceNotice resource={performance} what="data performa tim" />}
        notify={notify}
      />
    )
  } else if (page === 'Fraud Watchlist') content = <FraudWatchlistPage stream={stream} />
  else if (page === 'Recovery') content = <RecoveryPage live={live} />
  else if (page === 'Tiket & SLA') content = <TicketSlaPage live={live} now={now} notify={notify} />
  else if (page === 'QA & Rekaman') content = <QaRecordingPage notify={notify} />
  else content = <WallboardPage canCancel live={live} queue={queue} now={now} notify={notify} />

  return (
    <ConsoleTemplate
      header={
        <SupervisorHeader active={page} onNavigate={setPage} name={name} hasNotifications={hasAlerts} onSignOut={onSignOut} />
      }
      overlays={<Toast message={notice} />}
    >
      {content}
    </ConsoleTemplate>
  )
}
