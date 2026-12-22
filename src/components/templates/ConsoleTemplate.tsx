import type { ReactNode } from 'react'

/** Workspace shell (Agent Console, Supervisor Dashboard): header, optional status bar, page content, then overlays (modals, toast). */
export function ConsoleTemplate({
  header,
  statusBar,
  banner,
  overlays,
  children,
}: {
  header: ReactNode
  statusBar?: ReactNode
  banner?: ReactNode
  overlays?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-surface">
      {header}
      {statusBar}
      <main className="mx-auto w-full min-w-0 max-w-360 px-4 pt-4 pb-8 sm:px-6 sm:pt-6 lg:px-8">
        {banner}
        {children}
      </main>
      {overlays}
    </div>
  )
}
