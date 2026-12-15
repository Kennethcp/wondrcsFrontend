import { useState } from 'react'
import type { ApiStaff } from '../api/types'
import { Toast } from '../components/molecules'
import { SupervisorHeader, type SupervisorNavItem } from '../components/organisms/supervisor'
import { ConsoleTemplate } from '../components/templates'
import { useNow } from '../hooks/useNow'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { toQueuedCalls } from '../api/mappers'
import { slaBreaches } from '../lib/supervisor'
import { FraudWatchlistPage } from './supervisor/FraudWatchlistPage'
import { RecoveryPage } from './supervisor/RecoveryPage'
import { TicketSlaPage } from './supervisor/TicketSlaPage'
import { WallboardPage } from './supervisor/WallboardPage'

/** Signed-in Supervisor Dashboard: loads the backend data and picks the page to show. */
export function SupervisorDashboardPage({ staff, onSignOut }: { staff: ApiStaff; onSignOut: () => void }) {
  const live = useSupervisorLive()
  const [page, setPage] = useState<SupervisorNavItem>('Wallboard')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 2800)
  }

  const snap = live.snapshot.data
  const queue = snap ? toQueuedCalls(snap.snapshot, snap.receivedAt) : []
  const hasAlerts = Boolean(snap?.snapshot.queue.emergencySlaBreached) || slaBreaches(queue, now).length > 0

  let content
  if (page === 'Fraud Watchlist') content = <FraudWatchlistPage />
  else if (page === 'Recovery') content = <RecoveryPage live={live} />
  else if (page === 'Tiket & SLA') content = <TicketSlaPage live={live} now={now} notify={notify} />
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
