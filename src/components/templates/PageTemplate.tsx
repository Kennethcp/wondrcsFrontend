import type { ReactNode } from 'react'
import { Heading } from '../atoms'

/** Secondary workspace page: title, description, optional actions on the right, content. */
export function PageTemplate({
  title,
  description,
  actions,
  children,
}: {
  title: string
  description: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <Heading as="h1" size="display" className="break-words text-2xl leading-8 sm:text-[30px] sm:leading-9.5">
            {title}
          </Heading>
          <p className="mt-1 text-sm leading-5 text-ink-soft">{description}</p>
        </div>
        {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}
