import { useId, useState } from 'react'
import { hourMinute } from '../../../utilities/time'
import { shortDate } from '../../../utilities/date'
import { TICKET_STATUS } from '../../../utilities/tones'
import { categoryLabel } from '../../../utilities/labels'
import type { Ticket, TicketNote, TicketStatus } from '../../../types'
import { Button, Card, Divider, Heading, Pill } from '../../atoms'
import { DataItem, TicketNoteItem, TicketProgress } from '../../molecules'
import { TicketNoteForm } from './TicketNoteForm'
import { TicketStatusModal, type TicketStatusAction } from './TicketStatusModal'

const TRANSITIONS: Record<TicketStatus, { to: TicketStatus; label: string; variant: 'primary' | 'outline' | 'dangerOutline' }[]> = {
  CREATED: [
    { to: 'IN_PROGRESS', label: 'Mulai proses', variant: 'primary' },
    { to: 'CANCELLED', label: 'Batalkan', variant: 'dangerOutline' },
  ],
  IN_PROGRESS: [
    { to: 'COMPLETED', label: 'Selesaikan', variant: 'primary' },
    { to: 'WAITING_CUSTOMER', label: 'Minta konfirmasi nasabah', variant: 'outline' },
  ],
  WAITING_CUSTOMER: [
    { to: 'IN_PROGRESS', label: 'Lanjutkan proses', variant: 'primary' },
  ],
  COMPLETED: [],
  CANCELLED: [],
}

export function TicketDetail({
  ticket,
  statusLocked,
  onChangeStatus,
  onAddNote,
  pendingAction,
}: {
  ticket: Ticket
  statusLocked: boolean
  onChangeStatus: (status: TicketStatus, details?: { message?: string; resolutionNotes?: string }) => Promise<boolean>
  onAddNote: (text: string, visibility: TicketNote['visibility']) => Promise<boolean>
  pendingAction?: string
}) {
  const id = useId()
  const [pendingStatus, setPendingStatus] = useState<TicketStatusAction | null>(null)
  const s = TICKET_STATUS[ticket.status]
  const cancelled = ticket.status === 'CANCELLED'

  return (
    <Card className="gap-6 p-4 sm:p-8" labelledBy={`${id}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Heading id={`${id}-title`} size="xl">
              {ticket.id}
            </Heading>
            <Pill tone={s.tone} size="md">
              {s.label}
            </Pill>
            {ticket.sla && !cancelled && ticket.status !== 'COMPLETED' && (
              <Pill tone="red" dot size="md">
                {ticket.sla}
              </Pill>
            )}
          </div>
          <p className="mt-1 text-[15px] leading-5.5 font-medium">{ticket.subject}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TRANSITIONS[ticket.status].map((t) => (
            <Button
              key={t.to}
              variant={t.variant}
              disabled={statusLocked || Boolean(pendingAction)}
              onClick={() => {
                if (t.to === 'WAITING_CUSTOMER' || t.to === 'COMPLETED') setPendingStatus(t.to)
                else void onChangeStatus(t.to)
              }}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      {pendingAction === 'detail' && <p role="status" className="text-sm text-ink-soft">Memuat detail tiket…</p>}
      {pendingAction === 'status' && <p role="status" className="text-sm text-ink-soft">Memproses perubahan status tiket…</p>}

      {ticket.assignedTo && (
        <p className="text-sm text-ink-soft">
          Penanggung jawab: {ticket.assignedTo.fullName}.
          {statusLocked && ' Hanya petugas yang ditugaskan atau Supervisor yang dapat mengubah status.'}
        </p>
      )}

      {ticket.status === 'WAITING_CUSTOMER' && (
        <div role="status" className="flex flex-col gap-1 rounded-2xl bg-[#ffe9da] px-5 py-4">
          <p className="text-sm leading-5 font-bold text-[#b8541a]">Menunggu konfirmasi nasabah</p>
          <p className="text-[13px] leading-5 text-ink">
            Permintaan sudah dikirim ke aplikasi nasabah. Pilih <span className="font-bold">Lanjutkan proses</span> setelah nasabah merespons.
          </p>
        </div>
      )}

      {ticket.status === 'COMPLETED' && (
        <section aria-labelledby={`${id}-resolution`} className="flex flex-col gap-1 rounded-2xl bg-[#e3f6ec] px-5 py-4">
          <Heading as="h3" id={`${id}-resolution`} className="text-[#1b7a50]">
            Tiket selesai
          </Heading>
          {ticket.resolutionNotes ? (
            <p className="text-sm leading-5 wrap-break-word whitespace-pre-wrap text-ink">{ticket.resolutionNotes}</p>
          ) : (
            <p className="text-[13px] leading-5 text-ink-soft">Tidak ada catatan penyelesaian.</p>
          )}
        </section>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        <DataItem label="Kategori" value={categoryLabel(ticket.category)} />
        <DataItem label="Nasabah" value={ticket.customer} />
        <DataItem label="Dibuat" value={`${shortDate(ticket.createdAt)} · ${hourMinute(ticket.createdAt)}`} />
        <DataItem label="Call UUID" value={<span className="font-mono text-xs">{ticket.callUuid}</span>} />
      </dl>

      <TicketProgress status={ticket.status} />
      <TicketStatusModal
        ticket={ticket}
        action={pendingStatus}
        onClose={() => setPendingStatus(null)}
        onSubmit={async (action, text) => {
          const saved = await onChangeStatus(action, action === 'COMPLETED' ? { resolutionNotes: text } : { message: text })
          if (saved) setPendingStatus(null)
          return saved
        }}
      />

      <Divider />

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby={`${id}-notes`}>
          <Heading as="h3" id={`${id}-notes`}>
            Catatan
          </Heading>
          {pendingAction === 'detail' && ticket.notes.length === 0 ? (
            <p role="status" className="mt-3 text-[13px] text-ink-soft">Memuat catatan tiket…</p>
          ) : ticket.notes.length === 0 ? (
            <p className="mt-3 text-[13px] text-ink-soft">Belum ada catatan.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {[...ticket.notes].reverse().map((n, i) => (
                <TicketNoteItem key={`${n.at}-${i}`} note={n} />
              ))}
            </ul>
          )}
        </section>

        <TicketNoteForm titleId={`${id}-add`} disabled={cancelled || Boolean(pendingAction)} sending={pendingAction === 'note'} onAdd={onAddNote} />
      </div>
    </Card>
  )
}
