import { useId } from 'react'
import type { WatchAlert } from '../../../types'
import { Pill } from '../../atoms'
import { DataItem, Timeline } from '../../molecules'

const HEADER = {
  FRAUD_REPORTED: { box: 'bg-[#fde8e8]', shape: 'bg-[#fbd3d4]' },
  VERIFICATION_FAILED: { box: 'bg-[#ece6fa]', shape: 'bg-[#ddd3f5]' },
} as const

/** Selected alert: who, what happened and the call's CALL_EVENT trail (GET /api/calls/:uuid/events). */
export function AlertDetailCard({ alert }: { alert: WatchAlert | null }) {
  const id = useId()
  if (!alert) {
    return (
      <section className="grid min-h-80 place-items-center rounded-[20px] bg-white p-6 text-center text-sm text-ink-soft shadow-card">
        Pilih alert untuk melihat detail.
      </section>
    )
  }
  const h = HEADER[alert.type]
  return (
    <section aria-labelledby={id} className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-card">
      <div className={`relative overflow-hidden px-6 pt-6 pb-6 ${h.box}`}>
        <span aria-hidden="true" className={`absolute -top-20 -right-15 size-50 rounded-full ${h.shape}`} />
        <div className="relative flex flex-col gap-3">
          <span className="flex w-fit flex-wrap gap-1.5">
            <Pill tone={alert.type === 'FRAUD_REPORTED' ? 'danger' : 'purple'} size="md">
              {alert.type}
            </Pill>
            {alert.live && (
              <Pill tone="white" size="md">
                Live
              </Pill>
            )}
          </span>
          <div>
            <h2 id={id} className="text-[22px] leading-7.5 font-bold">
              {alert.caller} {alert.mode === 'GUEST' && !alert.pending && <span className="font-medium">(tamu)</span>}
            </h2>
            <p className="mt-1 text-sm leading-5 text-ink-soft">{alert.summary}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          <DataItem label="Agent" value={alert.agent} size="md" />
          <DataItem label="Durasi" value={alert.duration} size="md" />
          <DataItem label="Verifikasi" value={alert.verification} size="md" />
          <DataItem label="Aksi" value={alert.action} size="md" />
        </dl>
        <p className="font-mono text-xs leading-4.5 break-all text-ink-soft">Call UUID {alert.callUuid}</p>
        <div className="border-t border-[#efefef] pt-4">
          <h3 className="mb-4 text-sm leading-5 font-bold">Jejak event</h3>
          {alert.events.length ? (
            <Timeline events={alert.events} label={`Jejak event ${alert.caller}`} />
          ) : (
            <p className="text-sm text-ink-soft">{alert.pending ? 'Memuat jejak event…' : 'Belum ada event.'}</p>
          )}
        </div>
      </div>
    </section>
  )
}
