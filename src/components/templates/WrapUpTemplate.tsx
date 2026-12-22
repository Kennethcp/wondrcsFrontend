import type { ReactNode } from 'react'

/** Wrap-up: summary on top, progress and notes below it, Mini-Ticket on the right. */
export function WrapUpTemplate({
  summary,
  progress,
  notes,
  aside,
}: {
  summary: ReactNode
  progress: ReactNode
  notes: ReactNode
  aside: ReactNode
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,860fr)_minmax(0,496fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        {summary}
        <div className="grid min-w-0 grid-cols-1 items-start gap-5 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5">{progress}</div>
          {notes}
        </div>
      </div>
      <div className="min-w-0">{aside}</div>
    </div>
  )
}
