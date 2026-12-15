/** Primary navigation tabs in the console header. */
export function NavTabs<T extends string>({
  items,
  active,
  onNavigate,
  dense = false,
}: {
  items: readonly T[]
  active: T
  onNavigate: (item: T) => void
  /** Tighter tabs for longer menus (Supervisor Dashboard). */
  dense?: boolean
}) {
  return (
    <nav aria-label="Navigasi utama" className="flex h-11 w-max items-center gap-1 rounded-full bg-field p-1">
      {items.map((item) => {
        const isActive = item === active
        return (
          <button
            key={item}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(item)}
            className={`h-9 rounded-full leading-5 whitespace-nowrap transition ${dense ? 'px-4 text-[13px]' : 'px-5 text-sm'} ${isActive ? 'bg-lime font-bold' : 'hover:bg-black/5'}`}
          >
            {item}
          </button>
        )
      })}
    </nav>
  )
}
