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
    <div className="grid items-start gap-5 xl:grid-cols-[860fr_496fr]">
      <div className="flex flex-col gap-5">
        {summary}
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-5">{progress}</div>
          {notes}
        </div>
      </div>
      {aside}
    </div>
  )
}
