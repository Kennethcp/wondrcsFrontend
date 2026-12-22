import type { ReactNode } from 'react'

/**
 * Renders the shared rounded workspace surface.
 * @param props - Content, optional styling and the ID of its accessible heading.
 */
export function Card({
  className = '',
  children,
  labelledBy,
}: {
  className?: string
  children: ReactNode
  labelledBy?: string
}) {
  return (
    <section aria-labelledby={labelledBy} className={`flex min-w-0 flex-col rounded-[20px] bg-white p-4 shadow-card sm:p-6 ${className}`}>
      {children}
    </section>
  )
}
