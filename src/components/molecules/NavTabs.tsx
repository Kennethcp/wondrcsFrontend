/** Primary navigation tabs in the console header. */
export function NavTabs<T extends string>({
  items,
  active,
  onNavigate,
}: {
  items: readonly T[]
  active: T
  onNavigate: (item: T) => void
}) {
  return (
    <nav aria-label="Navigasi utama" className="flex h-11 items-center gap-1 rounded-full bg-field p-1">
      {items.map((item) => {
        const isActive = item === active
        return (
          <button
            key={item}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(item)}
            className={`h-9 rounded-full px-5 text-sm leading-5 transition ${isActive ? 'bg-lime font-bold' : 'hover:bg-black/5'}`}
          >
            {item}
          </button>
        )
      })}
    </nav>
  )
}
