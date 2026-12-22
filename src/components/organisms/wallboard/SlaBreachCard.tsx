import { useId } from 'react'
import { categoryLabel } from '../../../utilities/labels'
import { QUEUE_SLA_LABEL, type SlaBreach } from '../../../utilities/supervisor'
import { formatClock } from '../../../utilities/time'
import { Card, Pill } from '../../atoms'
import { SlaAlertItem } from '../../molecules'

/** Waiting calls that have passed their queue SLA. */
export function SlaBreachCard({ breaches }: { breaches: SlaBreach[] }) {
  const id = useId()
  return (
    <Card labelledBy={id} className="min-h-50 gap-4 p-6">
      <div className="flex items-center justify-between">
        <h2 id={id} className="text-base leading-5.5 font-bold">
          Pelanggaran SLA
        </h2>
        <Pill tone={breaches.length ? 'danger' : 'mint'} size="md">
          <span className="tabular-nums">{breaches.length}</span>
          <span className="sr-only"> panggilan</span>
        </Pill>
      </div>
      {breaches.length === 0 ? (
        <p className="grid flex-1 place-items-center rounded-[14px] bg-surface px-4 py-6 text-center text-[13px] text-ink-soft">
          Semua antrean masih dalam SLA.
        </p>
      ) : (
        <ul aria-live="polite" className="flex max-h-32 flex-col gap-2.5 overflow-y-auto">
          {breaches.map(({ call, seconds }) => (
            <SlaAlertItem
              key={call.id}
              title={`${categoryLabel(call.category)} · ${call.mode === 'GUEST' ? 'Tamu' : call.caller}`}
              detail={`Menunggu lebih dari ${QUEUE_SLA_LABEL[call.queue]}`}
              waited={formatClock(seconds)}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}
