import type { ReactNode } from 'react'

/**
 * Main column plus a narrower side column (900 : 460 in the Supervisor frames);
 * stacks below 1280px. `stickyAside` keeps a detail pane in view while the list scrolls.
 */
export function SplitTemplate({ main, aside, stickyAside = false, asideFirstOnMobile = false }: { main: ReactNode; aside: ReactNode; stickyAside?: boolean; asideFirstOnMobile?: boolean }) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,900fr)_minmax(0,460fr)]">
      <div className={`flex min-w-0 flex-col gap-4 ${asideFirstOnMobile ? 'order-2 xl:order-1' : ''}`}>{main}</div>
      <div className={`flex min-w-0 flex-col gap-4 ${stickyAside ? 'xl:sticky xl:top-6' : ''} ${asideFirstOnMobile ? 'order-1 xl:order-2' : ''}`}>{aside}</div>
    </div>
  )
}
