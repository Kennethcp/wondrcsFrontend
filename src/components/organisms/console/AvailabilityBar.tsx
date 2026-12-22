import { formatClock } from '../../../utilities/time'
import type { AgentStatus, CallPhase } from '../../../types'
import { Dot } from '../../atoms'
import { SegmentedControl, StatItem, type SegmentOption } from '../../molecules'

const STATUS_OPTIONS: SegmentOption<AgentStatus>[] = [
  { value: 'offline', label: 'Offline', dot: 'bg-[#b5b5b5]' },
  { value: 'available', label: 'Tersedia', dot: 'bg-teal' },
  { value: 'away', label: 'Istirahat', dot: 'bg-purple' },
]

export type AvailabilityStat = { label: string; value: string }

function SystemPill({ active, tone, children }: { active: boolean; tone: 'orange' | 'lime'; children: string }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs leading-4.25 transition ${
        active ? `${tone === 'orange' ? 'bg-orange' : 'bg-lime'} font-bold text-ink` : 'bg-[#ededed] font-semibold text-[#8c8c8c]'
      }`}
    >
      {active && <Dot color="bg-ink" />}
      {children}
    </span>
  )
}

/** Status bar: agent availability, system states (BUSY / WRAP_UP) and live stats. */
export function AvailabilityBar({
  status,
  onChange,
  phase,
  wrapUpSecondsLeft,
  stats,
  pending = false,
}: {
  status: AgentStatus
  onChange: (status: AgentStatus) => void
  /** Current call phase; BUSY and WRAP_UP are system-managed. */
  phase?: CallPhase
  wrapUpSecondsLeft: number
  stats: AvailabilityStat[]
  pending?: boolean
}) {
  const busy = phase === 'active'
  const wrapUp = phase === 'wrapUp'

  return (
    <section aria-label="Status ketersediaan" className="border-b border-hairline bg-white">
      <div className="mx-auto flex min-h-16 max-w-360 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <span id="availability-title" className="text-[13px] leading-5 font-medium text-ink-soft">
          Status
        </span>
        {/* While the system overrides the status, the chosen status is shown outlined only. */}
        <SegmentedControl
          options={STATUS_OPTIONS}
          value={status}
          onChange={onChange}
          disabled={pending}
          labelledBy="availability-title"
          tone={busy || wrapUp ? 'white' : 'lime'}
        />
        {pending && <span role="status" className="text-xs text-ink-soft">Mengubah status…</span>}

        <span aria-hidden="true" className="mx-1 h-7 w-px bg-hairline" />
        <span className="text-[13px] leading-5 font-medium text-ink-soft">Sistem</span>
        <SystemPill active={busy} tone="orange">
          Dalam panggilan
        </SystemPill>
        <SystemPill active={wrapUp} tone="lime">
          {wrapUp ? `Wrap-up · sisa ${formatClock(wrapUpSecondsLeft)}` : 'Wrap-up 30 dtk'}
        </SystemPill>

        <dl className="ml-auto flex w-full flex-wrap items-center gap-x-5 gap-y-1 lg:w-auto">
          {stats.map((stat) => (
            <StatItem key={stat.label} label={stat.label} value={stat.value} />
          ))}
        </dl>
      </div>
    </section>
  )
}
