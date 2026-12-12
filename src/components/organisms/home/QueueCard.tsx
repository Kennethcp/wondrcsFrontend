import { Pill, type PillTone } from '../../atoms'

export type QueueInfo = { title: string; sla: string; tone: PillTone; waiting: number; longest: string }

/** Queue depth card (Antrean darurat / standar). */
export function QueueCard({ queue }: { queue: QueueInfo }) {
  return (
    <section className="flex flex-1 flex-col gap-2 rounded-[20px] bg-white px-6 py-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] leading-4.5 font-medium text-ink-soft">{queue.title}</h2>
        <Pill tone={queue.tone} dot>
          {queue.sla}
        </Pill>
      </div>
      <p className="flex items-end gap-2">
        <span className="text-[30px] leading-9.5 font-bold tabular-nums">{queue.waiting}</span>
        <span className="text-xs leading-6 text-ink-soft">menunggu · terlama {queue.longest}</span>
      </p>
    </section>
  )
}
