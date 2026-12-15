import { useId, type ReactNode } from 'react'
import { Card } from '../atoms'

/** Card with a chart title, a one-line description and an optional legend on the right. */
export function ChartCard({
  title,
  description,
  legend,
  className = '',
  children,
}: {
  title: string
  description: string
  legend?: ReactNode
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <Card labelledBy={id} className={`gap-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id={id} className="text-[22px] leading-7.5 font-semibold">
            {title}
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-ink-soft">{description}</p>
        </div>
        {legend && <ul className="flex flex-wrap gap-x-5 gap-y-1">{legend}</ul>}
      </div>
      {children}
    </Card>
  )
}
