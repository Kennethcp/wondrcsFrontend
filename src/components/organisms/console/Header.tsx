import { WorkspaceHeader } from '../shell'

const NAV_ITEMS = ['Halaman Utama', 'Riwayat', 'Ticket', 'Performa'] as const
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
      user={{
        name: agent.name,
        subtitle: agent.id ? `Agent · ${agent.id}` : 'Agent',
        initials: agent.initials,
      }}
      hasNotifications={hasNotifications}
      onSignOut={onSignOut}
    />
  )
}
