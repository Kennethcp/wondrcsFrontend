import { QUEUE_SLA_LABEL, queueSummary } from '../../../utilities/supervisor'
import { formatClock } from '../../../utilities/time'
import type { QueuedCall } from '../../../types'
import { QueueTile } from '../../molecules'

/** Emergency and standard queue depth, side by side. */
export function QueueOverview({ calls, now }: { calls: QueuedCall[]; now: number }) {
  const emergency = queueSummary(calls, 'emergency', now)
  const standard = queueSummary(calls, 'standard', now)
  return (
    <>
      <QueueTile
        tone="orange"
        title="Antrean darurat"
        categories="Blokir kartu & laporan fraud · prioritas"
        waiting={emergency.waiting}
        longest={formatClock(emergency.longest)}
        sla={QUEUE_SLA_LABEL.emergency}
        breached={emergency.breached}
      />
      <QueueTile
        tone="teal"
        title="Antrean standar"
        categories="Masalah login & umum"
        waiting={standard.waiting}
        longest={formatClock(standard.longest)}
        sla={QUEUE_SLA_LABEL.standard}
        breached={standard.breached}
      />
    </>
  )
}
