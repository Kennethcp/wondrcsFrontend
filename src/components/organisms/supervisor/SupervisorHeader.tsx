import { initialsOf } from '../../../lib/people'
import { WorkspaceHeader } from '../shell'

// Performa and QA & Rekaman are hidden until the backend has endpoints for them
// (pages/supervisor/PerformancePage.tsx and QaRecordingPage.tsx are kept).
const SUPERVISOR_NAV = ['Wallboard', 'Fraud Watchlist', 'Recovery', 'Tiket & SLA'] as const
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
