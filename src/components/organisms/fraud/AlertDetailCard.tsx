import { useId } from 'react'
import { teamAgent } from '../../../data/supervisorSample'
import { ALERT_TYPE_LABEL, verificationLabel } from '../../../utilities/labels'
import { ALERT_STATUS } from '../../../utilities/supervisor'
import type { WatchAlert } from '../../../types'
import { Button, Pill } from '../../atoms'
import { DataItem, Timeline } from '../../molecules'

const HEADER = {
  FRAUD_REPORTED: { box: 'bg-[#fde8e8]', shape: 'bg-[#fbd3d4]' },
  VERIFICATION_FAILED: { box: 'bg-[#ece6fa]', shape: 'bg-[#ddd3f5]' },
} as const

/** Selected alert: who, what happened, the CALL_EVENT trail and the review actions. */
export function AlertDetailCard({
  alert,
  onMarkReviewed,
  onClose,
  onOpenInvestigation,
}: {
  alert: WatchAlert | null
  /** Review / close / investigate; each button is hidden when its handler is absent. */
  onMarkReviewed?: () => void
  onClose?: () => void
  onOpenInvestigation?: () => void
}) {
  const id = useId()
  if (!alert) {
    return (
      <section className="grid min-h-80 place-items-center rounded-[20px] bg-white p-6 text-center text-sm text-ink-soft shadow-card">
        Pilih alert untuk melihat detail.
      </section>
    )
  }
  const agent = teamAgent(alert.agentId)
  const h = HEADER[alert.type]
  return (
    <section aria-labelledby={id} className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-card">
      <div className={`relative overflow-hidden px-6 pt-6 pb-6 ${h.box}`}>
        <span aria-hidden="true" className={`absolute -top-20 -right-15 size-50 rounded-full ${h.shape}`} />
        <div className="relative flex flex-col gap-3">
          <span className="w-fit">
            <Pill tone={alert.type === 'FRAUD_REPORTED' ? 'danger' : 'purple'} size="md">
              {ALERT_TYPE_LABEL[alert.type]} · {ALERT_STATUS[alert.status].label}
            </Pill>
          </span>
          <div>
            <h2 id={id} className="text-[22px] leading-7.5 font-bold">
              {alert.caller} {alert.mode === 'GUEST' && <span className="font-medium">(tamu)</span>}
            </h2>
            <p className="mt-1 text-sm leading-5 text-ink-soft">{alert.summary}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          <DataItem label="Agent" value={`${agent.name} · ${agent.id}`} size="md" />
          <DataItem label="Durasi" value={alert.duration} size="md" />
          <DataItem label="Verifikasi" value={verificationLabel(alert.verification)} size="md" />
          <DataItem label="Aksi" value={alert.action} size="md" />
        </dl>
        <div className="border-t border-[#efefef] pt-4">
          <h3 className="mb-4 text-sm leading-5 font-bold">Jejak event</h3>
          <Timeline events={alert.events} label={`Jejak event ${alert.caller}`} />
        </div>
        {(onMarkReviewed || onClose || onOpenInvestigation) && (
          <div className="grid grid-cols-2 gap-3">
            {alert.status === 'NEW' && onMarkReviewed && (
              <Button className="h-11" onClick={onMarkReviewed}>
                Tandai ditinjau
              </Button>
            )}
            {alert.status !== 'NEW' && onClose && (
              <Button className="h-11" onClick={onClose} disabled={alert.status === 'CLOSED'}>
                {alert.status === 'CLOSED' ? 'Sudah selesai' : 'Tandai selesai'}
              </Button>
            )}
            {onOpenInvestigation && (
              <Button variant="primary" className="h-11" onClick={onOpenInvestigation} disabled={Boolean(alert.investigationTicketId)}>
                {alert.investigationTicketId ? alert.investigationTicketId : 'Buka investigasi'}
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
