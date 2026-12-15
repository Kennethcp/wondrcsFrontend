import { WorkspaceHeader } from '../shell'

// "Performa" is hidden until the backend has an agent performance endpoint (pages/MyPerformancePage.tsx).
const NAV_ITEMS = ['Halaman Utama', 'Riwayat', 'Ticket'] as const
export type NavItem = (typeof NAV_ITEMS)[number]

export type AgentProfile = { name: string; id: string; initials: string }

/** Agent Console header. */
export function Header({
  active,
  onNavigate,
  agent,
  hasNotifications = false,
  onSignOut,
}: {
  active: NavItem
  onNavigate: (item: NavItem) => void
  agent: AgentProfile
  hasNotifications?: boolean
  onSignOut?: () => void
}) {
  return (
    <WorkspaceHeader
      product="Agent Console"
      items={NAV_ITEMS}
      active={active}
      onNavigate={onNavigate}
      user={{ name: agent.name, subtitle: `Agent · ${agent.id}`, initials: agent.initials }}
      hasNotifications={hasNotifications}
      onSignOut={onSignOut}
    />
  )
}
