import { useEffect, useRef, type ReactNode } from 'react'

/** Right-hand side panel over a light backdrop. */
export function Drawer({
  open,
  onClose,
  labelledBy,
  children,
}: {
  open: boolean
  onClose: () => void
  labelledBy: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('input:not([readonly]), textarea')?.focus()
    return () => previous?.focus()
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/20" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        className="h-dvh w-full max-w-132 overflow-y-auto bg-white px-4 pt-5 pb-5 sm:px-8 sm:pt-7 sm:pb-7 shadow-[-12px_0_40px_rgba(0,0,0,0.12)]"
      >
        {children}
      </div>
    </div>
  )
}
