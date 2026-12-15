import { useId, useState, type FormEvent } from 'react'
import { shortDate, timeOfDay } from '../../../lib/time'
import { TICKET_STATUS } from '../../../lib/tones'
import type { Ticket, TicketNote, TicketStatus } from '../../../types'
import { Button, Card, Divider, Heading, Pill, TextArea } from '../../atoms'
import { DataItem, TicketNoteItem, TicketProgress } from '../../molecules'
import { TicketNoteForm } from './TicketNoteForm'

// Allowed transitions (backend PATCH /api/tickets/{ticketNo}): CREATED -> IN_PROGRESS | CANCELLED,
// IN_PROGRESS -> WAITING_CUSTOMER | COMPLETED, WAITING_CUSTOMER -> IN_PROGRESS | CANCELLED.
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
    { to: 'CANCELLED', label: 'Batalkan', variant: 'dangerOutline' },
  ],
  COMPLETED: [],
  CANCELLED: [],
}

/**
 * One Mini-Ticket: status actions, details, notes. Completing asks for resolution
 * notes (sent to the customer; the backend requires them). The callbacks resolve
 * to true on success; `busy` locks the actions while a request runs.
 */
export function TicketDetail({
  ticket,
  busy = false,
  onChangeStatus,
  onAddNote,
}: {
  ticket: Ticket
  busy?: boolean
  onChangeStatus: (status: TicketStatus, resolutionNotes?: string) => Promise<boolean> | void
  onAddNote: (text: string, visibility: TicketNote['visibility']) => Promise<boolean> | void
}) {
  const id = useId()
  const s = TICKET_STATUS[ticket.status]
  const cancelled = ticket.status === 'CANCELLED'
  const [completing, setCompleting] = useState(false)
  const [resolution, setResolution] = useState('')

  const complete = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!resolution.trim()) return
    if ((await onChangeStatus('COMPLETED', resolution.trim())) !== false) {
      setCompleting(false)
      setResolution('')
    }
  }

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
            <Button
              key={t.to}
              variant={t.variant}
              disabled={busy || completing}
              onClick={() => (t.to === 'COMPLETED' ? setCompleting(true) : onChangeStatus(t.to))}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      {completing && (
        <form onSubmit={complete} className="flex flex-col gap-3 rounded-2xl bg-[#def4f1] p-5" aria-labelledby={`${id}-resolve`}>
          <Heading as="h3" id={`${id}-resolve`}>
            Catatan penyelesaian
          </Heading>
          <p className="text-[13px] leading-5 text-ink-soft">Dikirim ke nasabah bersama status Selesai.</p>
          <TextArea
            aria-label="Catatan penyelesaian"
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder="Contoh: Kartu pengganti sudah dikirim ke alamat terdaftar."
            className="h-24 bg-white"
            maxLength={1000}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button onClick={() => setCompleting(false)} disabled={busy}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={busy || !resolution.trim()}>
              Selesaikan tiket
            </Button>
          </div>
        </form>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        <DataItem label="Kategori" value={ticket.category} />
        <DataItem label="Nasabah" value={ticket.customer} />
        <DataItem label="Dibuat" value={`${shortDate(ticket.createdAt)} · ${timeOfDay(ticket.createdAt).slice(0, 5)}`} />
        <DataItem label="Call UUID" value={<span className="font-mono text-xs">{ticket.callUuid}</span>} />
      </dl>

      {(ticket.description || ticket.resolutionNotes) && (
        <div className="grid gap-4 md:grid-cols-2">
          {ticket.description && (
            <div>
              <p className="text-xs leading-4 text-ink-soft">Deskripsi</p>
              <p className="mt-1 text-sm leading-5.5 whitespace-pre-line">{ticket.description}</p>
            </div>
          )}
          {ticket.resolutionNotes && (
            <div>
              <p className="text-xs leading-4 text-ink-soft">Catatan penyelesaian</p>
              <p className="mt-1 text-sm leading-5.5 whitespace-pre-line">{ticket.resolutionNotes}</p>
            </div>
          )}
        </div>
      )}

      <TicketProgress status={ticket.status} />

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

        <TicketNoteForm titleId={`${id}-add`} disabled={cancelled || ticket.status === 'COMPLETED' || busy} onAdd={onAddNote} />
      </div>
    </Card>
  )
}
