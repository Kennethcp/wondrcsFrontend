import { initialsOf } from '../../../utilities/people'
import { WorkspaceHeader } from '../shell'

const SUPERVISOR_NAV = ['Wallboard', 'Riwayat', 'Performa', 'Fraud Watchlist', 'Recovery', 'Tiket & SLA', 'QA & Rekaman'] as const
export type SupervisorNavItem = (typeof SUPERVISOR_NAV)[number]

/** Supervisor Dashboard header. */
export function SupervisorHeader({
  active,
  onNavigate,
  name,
  hasNotifications = false,
  onSignOut,
}: {
  active: SupervisorNavItem
  onNavigate: (item: SupervisorNavItem) => void
  name: string
  hasNotifications?: boolean
  onSignOut?: () => void
}) {
  return (
    <WorkspaceHeader
      product="Supervisor Dashboard"
      items={SUPERVISOR_NAV}
      active={active}
      onNavigate={onNavigate}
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
