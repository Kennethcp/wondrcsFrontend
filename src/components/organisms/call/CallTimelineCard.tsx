import type { CallSession } from '../../../types'
import { Card, Heading } from '../../atoms'
import { Timeline } from '../../molecules'

export function CallTimelineCard({ call, className = '', loading = false }: { call: CallSession; className?: string; loading?: boolean }) {
  return (
    <Card className={`gap-5 ${className}`} labelledBy="timeline-title">
      <div className="flex items-center justify-between gap-2">
        <Heading id="timeline-title">Timeline panggilan</Heading>
        <span className="inline-flex h-6.5 items-center rounded-full bg-field px-2.5 text-[11px] font-semibold text-ink-soft">
          Riwayat kejadian
        </span>
      </div>
      <div className="-mr-2 max-h-90 overflow-y-auto pr-2" aria-live="polite" aria-busy={loading}>
        {loading && call.timeline.length === 0 && <p role="status" className="text-sm text-ink-soft">Memuat timeline panggilan…</p>}
        <Timeline events={call.timeline} label="Timeline panggilan" />
      </div>
    </Card>
  )
}
