import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'

/** Primary navigation tabs in the console header. */
export function NavTabs<T extends string>({ items, routes, dense = false }: {
  items: readonly T[]
  routes: Record<T, string>
  dense?: boolean
}) {
  const { pathname, search } = useLocation()
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const scroller = nav.current?.parentElement
    const active = nav.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!scroller || !active || scroller.scrollWidth <= scroller.clientWidth) return
    const bounds = scroller.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    if (item.left < bounds.left) scroller.scrollLeft += item.left - bounds.left
    else if (item.right > bounds.right) scroller.scrollLeft += item.right - bounds.right
  }, [pathname])
  return (
    <nav ref={nav} aria-label="Navigasi utama" className="flex min-h-11 w-max items-center gap-1 rounded-full bg-field p-1">
      {items.map((item) => (
        <NavLink
          key={item}
          to={{ pathname: routes[item], search: pathname === routes[item] || (item === 'Riwayat' && pathname.startsWith(`${routes[item]}/`)) ? search : '' }}
          end={item !== 'Riwayat'}
          className={({ isActive }) => `flex h-10 items-center sm:h-9 rounded-full leading-5 whitespace-nowrap transition ${dense ? 'px-4 text-[13px]' : 'px-5 text-sm'} ${isActive ? 'bg-lime font-bold' : 'hover:bg-black/5'}`}
        >
          {item}
        </NavLink>
      ))}
    </nav>
  )
}
