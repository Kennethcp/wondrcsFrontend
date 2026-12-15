import { Avatar, BellIcon, Logo } from '../../atoms'
import { NavTabs } from '../../molecules'

const NAV_ITEMS = ['Halaman Utama', 'Riwayat', 'Ticket', 'Performa'] as const
export type NavItem = (typeof NAV_ITEMS)[number]

export type AgentProfile = { name: string; id: string; initials: string }

export function Header({
  active,
  onNavigate,
  agent,
  hasNotifications = false,
}: {
  active: NavItem
  onNavigate: (item: NavItem) => void
  agent: AgentProfile
  hasNotifications?: boolean
}) {
  return (
    <header className="border-b border-hairline bg-white">
      <div className="mx-auto grid h-20 max-w-360 grid-cols-[1fr_auto_1fr] items-center gap-4 px-7">
        <div className="flex items-center gap-4">
          <Logo className="h-14.25 w-40.5" />
          <span aria-hidden="true" className="h-8 w-px bg-hairline" />
          <div className="hidden sm:block">
            <p className="text-lg leading-6 font-bold">CallCS</p>
            <p className="text-xs leading-4 font-medium text-ink-soft">Agent Console</p>
          </div>
        </div>

        <NavTabs items={NAV_ITEMS} active={active} onNavigate={onNavigate} />

        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            aria-label={hasNotifications ? 'Notifikasi (ada yang baru)' : 'Notifikasi'}
            className="relative grid size-9 place-items-center rounded-full transition hover:bg-black/5"
          >
            <BellIcon className="size-5.5" />
            {hasNotifications && <span className="absolute top-1.5 right-1.5 size-2.25 rounded-full bg-[#e5484d] ring-2 ring-white" />}
          </button>
          <span aria-hidden="true" className="h-8 w-px bg-hairline" />
          <div className="hidden min-w-0 md:block">
            <p className="truncate text-sm leading-5 font-bold">{agent.name}</p>
            <p className="text-xs leading-4 text-ink-soft">Agent · {agent.id}</p>
          </div>
          <Avatar initials={agent.initials} />
        </div>
      </div>
    </header>
  )
}
