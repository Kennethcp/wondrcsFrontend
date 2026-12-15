import type { ReactNode } from 'react'

/**
 * Main column plus a narrower side column (900 : 460 in the Supervisor frames);
 * stacks below 1280px. `stickyAside` keeps a detail pane in view while the list scrolls.
 */
export function SplitTemplate({ main, aside, stickyAside = false }: { main: ReactNode; aside: ReactNode; stickyAside?: boolean }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[900fr_460fr]">
      <div className="flex min-w-0 flex-col gap-4">{main}</div>
      <div className={`flex min-w-0 flex-col gap-4 ${stickyAside ? 'xl:sticky xl:top-6' : ''}`}>{aside}</div>
    </div>
  )
}
