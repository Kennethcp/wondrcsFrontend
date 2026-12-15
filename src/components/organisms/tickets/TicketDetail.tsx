import { useId, useState } from 'react'
import { shortDate, timeOfDay } from '../../../lib/time'
import { TICKET_STATUS } from '../../../lib/tones'
import type { Ticket, TicketNote, TicketStatus } from '../../../types'
import { Button, Card, Divider, Heading, Pill } from '../../atoms'
import { DataItem, Modal, TicketNoteItem, TicketProgress } from '../../molecules'
import { TicketNoteForm } from './TicketNoteForm'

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
  onChangeStatus,
  onAddNote,
}: {
  ticket: Ticket
  onChangeStatus: (status: TicketStatus, details?: { message?: string; resolutionNotes?: string }) => Promise<boolean>
  onAddNote: (text: string, visibility: TicketNote['visibility']) => void
}) {
  const id = useId()
  const [pendingStatus, setPendingStatus] = useState<'WAITING_CUSTOMER' | 'COMPLETED' | null>(null)
  const completing = pendingStatus === 'COMPLETED'
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const s = TICKET_STATUS[ticket.status]
  const cancelled = ticket.status === 'CANCELLED'

  return (
    <Card className="gap-6 p-8" labelledBy={`${id}-title`}>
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
            <Button key={t.to} variant={t.variant} onClick={() => { if (t.to === 'WAITING_CUSTOMER' || t.to === 'COMPLETED') {
                setMessage('')
                setPendingStatus(t.to)
              } else void onChangeStatus(t.to) }}>
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        <DataItem label="Kategori" value={ticket.category} />
        <DataItem label="Nasabah" value={ticket.customer} />
        <DataItem label="Dibuat" value={`${shortDate(ticket.createdAt)} · ${timeOfDay(ticket.createdAt).slice(0, 5)}`} />
        <DataItem label="Call UUID" value={<span className="font-mono text-xs">{ticket.callUuid}</span>} />
      </dl>

      <TicketProgress status={ticket.status} />
      <Modal open={pendingStatus !== null} labelledBy={`${id}-confirm`} onClose={() => { if (!sending) setPendingStatus(null) }}>
        <form className="grid gap-4 p-6" onSubmit={async (event) => {
          event.preventDefault()
          if (!pendingStatus || sending || !message.trim()) return
          setSending(true)
          try {
            const text = message.trim()
            const details = completing ? { resolutionNotes: text } : { message: text }
            if (await onChangeStatus(pendingStatus, details)) {
              setPendingStatus(null)
              setMessage('')
            }
          } finally {
            setSending(false)
          }
        }}>
          <Heading id={`${id}-confirm`}>{completing ? 'Selesaikan tiket' : 'Minta konfirmasi nasabah'}</Heading>
          <label className="grid gap-2">
            {completing ? 'Catatan penyelesaian (wajib)' : 'Pesan publik untuk nasabah'}
            <textarea className="rounded-xl border border-hairline p-3" value={message}
              onChange={(event) => setMessage(event.target.value)} required maxLength={1000} disabled={sending} />
          </label>
          <div className="flex justify-end gap-2">
            <Button disabled={sending} onClick={() => setPendingStatus(null)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={sending || !message.trim()}>{completing ? 'Simpan dan selesaikan' : 'Kirim permintaan'}</Button>
          </div>
        </form>
      </Modal>

      {ticket.resolutionNotes && (
        <section aria-labelledby={`${id}-resolution`}>
          <Heading as="h3" id={`${id}-resolution`}>Catatan penyelesaian</Heading>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm">{ticket.resolutionNotes}</p>
        </section>
      )}

      <Divider />

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby={`${id}-notes`}>
          <Heading as="h3" id={`${id}-notes`}>
            Catatan
          </Heading>
          {ticket.notes.length === 0 ? (
            <p className="mt-3 text-[13px] text-ink-soft">Belum ada catatan.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {[...ticket.notes].reverse().map((n, i) => (
                <TicketNoteItem key={`${n.at}-${i}`} note={n} />
              ))}
            </ul>
          )}
        </section>

        <TicketNoteForm titleId={`${id}-add`} disabled={cancelled} onAdd={onAddNote} />
      </div>
    </Card>
  )
}
