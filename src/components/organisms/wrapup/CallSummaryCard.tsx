import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import { formatClock, timeOfDay } from '../../../utilities/time'
import type { CallSession } from '../../../types'
import { Heading, Pill } from '../../atoms'
import { KpiTile } from '../../molecules'

const CONSENT_LABEL = { agreed: 'persetujuan diberikan', declined: 'tanpa rekaman (menolak)' } as const

/** Lime hero summarising the call that just ended. */
export function CallSummaryCard({ call }: { call: CallSession }) {
  const { caller } = call
  const ref = call.lastBlock?.ref
  const duration = call.answeredAt && call.endedAt ? Math.round((call.endedAt - call.answeredAt) / 1000) : 0
  const consentLabel = call.consent === 'agreed' || call.consent === 'declined' ? CONSENT_LABEL[call.consent] : 'tanpa rekaman'
  const guestSuffix = caller.mode === 'GUEST' ? (call.verified ? ' (terverifikasi)' : ' (tidak terverifikasi)') : ''

  const figures: { label: string; value: string; full?: string }[] = [
    { label: 'Durasi', value: formatClock(duration) },
    { label: 'Kualitas', value: call.quality ?? '—' },
    { label: 'Ref. blokir', value: ref ? `BLK-…-${ref.slice(-4)}` : '—', full: ref },
  ]

  return (
    <section aria-labelledby="wrap-name" className="relative isolate overflow-hidden rounded-3xl bg-lime p-4 shadow-card sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-30 -right-20 size-75 rounded-full bg-[#eaf38a]" />
        <div className="absolute top-30 -right-30 size-55 rounded-full bg-[#72dcd3]" />
      </div>
      <Pill tone="white" dot="bg-teal" size="md">
        Panggilan selesai · {call.endedAt ? timeOfDay(call.endedAt) : '—'}
      </Pill>
      <Heading as="h1" id="wrap-name" size="display" className="mt-4">
        {caller.name}
      </Heading>
      <p className="mt-1 text-sm leading-5 font-medium">
        {categoryLabel(caller.category)} · {CALLER_MODE_LABEL[caller.mode]}
        {guestSuffix} · {consentLabel}
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 lg:gap-x-8 lg:pr-24">
        {figures.map(({ label, value, full }) => (
          <KpiTile key={label} variant="onLime" label={label} value={value} title={full ?? value} />
        ))}
      </dl>
    </section>
  )
}
