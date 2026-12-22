import type { ReactNode } from 'react'

/** Beranda grid: hero · queues · today on top, history · tickets · readiness below. Without `queues` the hero takes their place. */
export function HomeTemplate({
  hero,
  queues,
  today,
  history,
  tickets,
  readiness,
}: {
  hero: ReactNode
  queues?: ReactNode
  today: ReactNode
  history: ReactNode
  tickets: ReactNode
  readiness: ReactNode
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2 xl:grid-cols-[minmax(0,664fr)_minmax(0,340fr)_minmax(0,340fr)] xl:grid-rows-[minmax(260px,auto)_minmax(544px,auto)]">
      <div className={`grid min-w-0 md:col-span-2 ${queues ? 'xl:col-span-1' : ''}`}>{hero}</div>
      {queues && <div className="flex min-w-0 flex-col gap-4">{queues}</div>}
      <div className="grid min-w-0">{today}</div>
      <div className="grid min-w-0 md:col-span-2 xl:col-span-1">{history}</div>
      <div className="grid min-w-0">{tickets}</div>
      <div className="grid min-w-0">{readiness}</div>
    </div>
  )
}
