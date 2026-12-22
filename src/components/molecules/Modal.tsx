import { useEffect, useRef, type ReactNode } from 'react'

/** Centered dialog over a dimmed backdrop. Escape (and optionally a backdrop click) calls onClose. */
export function Modal({
  open,
  onClose,
  labelledBy,
  role = 'dialog',
  closeOnBackdrop = true,
  className = '',
  children,
}: {
  open: boolean
  onClose: () => void
  labelledBy: string
  role?: 'dialog' | 'alertdialog'
  closeOnBackdrop?: boolean
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const first =
      ref.current?.querySelector<HTMLElement>('[data-autofocus]') ??
      ref.current?.querySelector<HTMLElement>('button, input, textarea')
    first?.focus()
    return () => previous?.focus()
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/45 p-4"
      onMouseDown={(e) => closeOnBackdrop && e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`relative min-w-0 w-full max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[28px] bg-white shadow-2xl ${className}`}
      >
        {children}
      </div>
    </div>
  )
}
