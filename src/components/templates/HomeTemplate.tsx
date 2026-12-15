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
    <div className="grid gap-x-4 gap-y-5 md:grid-cols-2 xl:grid-cols-[664fr_340fr_340fr] xl:grid-rows-[260px_minmax(544px,auto)]">
      <div className={`grid md:col-span-2 ${queues ? 'xl:col-span-1' : ''}`}>{hero}</div>
      {queues && <div className="flex flex-col gap-4">{queues}</div>}
      <div className="grid">{today}</div>
      <div className="grid md:col-span-2 xl:col-span-1">{history}</div>
      <div className="grid">{tickets}</div>
      <div className="grid">{readiness}</div>
    </div>
  )
}
