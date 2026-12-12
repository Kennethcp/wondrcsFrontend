import type { ReactNode } from 'react'
import { Heading } from '../atoms'

/** Secondary console page (Riwayat, Ticket): title, description, content. */
export function PageTemplate({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <Heading as="h1" size="display">
          {title}
        </Heading>
        <p className="mt-1 text-sm leading-5 text-ink-soft">{description}</p>
      </div>
      {children}
    </div>
  )
}
