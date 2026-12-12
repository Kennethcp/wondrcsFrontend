import type { ReactNode } from 'react'

/** White rounded surface with the console card shadow. */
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
    <section aria-labelledby={labelledBy} className={`flex flex-col rounded-[20px] bg-white p-6 shadow-card ${className}`}>
      {children}
    </section>
  )
}
