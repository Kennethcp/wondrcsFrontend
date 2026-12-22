import { Avatar, BellIcon, Logo, type AvatarTone } from '../../atoms'
import { NavTabs } from '../../molecules'

export type WorkspaceUser = { name: string; subtitle: string; initials: string; tone?: AvatarTone }

/** Top bar shared by the staff workspaces: brand + product, main navigation, notifications and the signed-in user. */
export function WorkspaceHeader<T extends string>({
  product,
  items,
  routes,
  user,
  hasNotifications = false,
  onSignOut,
}: {
  /** Shown under "CallCS", e.g. "Agent Console". */
  product: string
  items: readonly T[]
  routes: Record<T, string>
  user: WorkspaceUser
  hasNotifications?: boolean
  onSignOut?: () => void
}) {
  const wideNav = items.length > 6
  return (
    <header className="border-b border-hairline bg-white">
      <div className={`mx-auto grid max-w-360 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-7 ${wideNav ? '2xl:h-20 2xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] 2xl:py-0' : 'lg:h-20 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:py-0'}`}>
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Logo className="h-11 w-31 shrink-0 sm:h-14.25 sm:w-40.5" />
          <span aria-hidden="true" className="h-8 w-px bg-hairline" />
          <div className="hidden sm:block">
            <p className="text-lg leading-6 font-bold">CallCS</p>
            <p className="text-xs leading-4 font-medium whitespace-nowrap text-ink-soft">{product}</p>
          </div>
        </div>

        {/* Longer menus keep a second, scrollable row until there is enough room. */}
        <div className={`order-last col-span-2 min-w-0 -mx-1 overflow-x-auto px-1 ${wideNav ? '2xl:order-none 2xl:col-span-1 2xl:mx-0 2xl:overflow-visible 2xl:px-0' : 'lg:order-none lg:col-span-1 lg:mx-0 lg:overflow-visible lg:px-0'}`}>
          <NavTabs items={items} routes={routes} dense={items.length > 4} />
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-4">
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
            <p className="truncate text-sm leading-5 font-bold">{user.name}</p>
            <p className="truncate text-xs leading-4 text-ink-soft">{user.subtitle}</p>
          </div>
          <Avatar initials={user.initials} tone={user.tone} />
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="h-9 rounded-full px-3 text-[13px] leading-5 font-semibold text-ink-soft transition hover:bg-black/5 hover:text-ink"
            >
              Keluar
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
