import { supervisorRoutes } from '../../../utilities/routing/workspaceRoutes'
import { initialsOf } from '../../../utilities/people'
import { WorkspaceHeader } from '../shell'

const SUPERVISOR_NAV = ['Wallboard', 'Riwayat', 'Performa', 'Fraud Watchlist', 'Tiket & SLA', 'QA & Rekaman'] as const
export type SupervisorNavItem = (typeof SUPERVISOR_NAV)[number]

/** Supervisor Dashboard header. */
export function SupervisorHeader({
  name,
  hasNotifications = false,
  onSignOut,
}: {
  name: string
  hasNotifications?: boolean
  onSignOut?: () => void
}) {
  return (
    <WorkspaceHeader
      product="Supervisor Dashboard"
      items={SUPERVISOR_NAV}
      routes={supervisorRoutes}
      user={{
        name,
        subtitle: 'Supervisor',
        initials: initialsOf(name),
        tone: 'purple',
      }}
      hasNotifications={hasNotifications}
      onSignOut={onSignOut}
    />
  )
}
