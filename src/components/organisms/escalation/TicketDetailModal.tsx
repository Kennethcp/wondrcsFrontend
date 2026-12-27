import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getTicket } from '../../../api/endpoints'
import { toEscalationTicket } from '../../../api/mappers'
import type { ApiStaffTicketDetail } from '../../../api/types'
import { useResource } from '../../../hooks/useResource'
import { shortDate } from '../../../utilities/date'
import { categoryLabel, TICKET_ACTOR_LABEL, ticketPriorityLabel } from '../../../utilities/labels'
import { maskCif, maskPhone } from '../../../utilities/people'
import { supervisorCallPath } from '../../../utilities/routing/workspaceRoutes'
import { ticketClock } from '../../../utilities/supervisor'
import { hourMinute } from '../../../utilities/time'
import { TICKET_PRIORITY_TONE, TICKET_STATUS } from '../../../utilities/tones'
import type { EscalationTicket } from '../../../types'
import { Button, Pill } from '../../atoms'
import { DataItem, Modal, ResourceNotice, TicketEventList } from '../../molecules'

const DATA_GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 [&_dd]:whitespace-normal [&_dd]:break-words'

function dateTime(value: string | null) {
  if (!value) return '—'
  const at = Date.parse(value)
  return `${shortDate(at)}, ${hourMinute(at)}`
}

/** The API gives the creator only as an id; the name is on the CREATED event. */
function creatorOf(ticket: ApiStaffTicketDetail) {
  const created = ticket.events.find((event) => event.type === 'CREATED')
  if (created) return created.actorName ?? TICKET_ACTOR_LABEL[created.actorType] ?? '—'
  return ticket.createdBy === null ? '—' : `Staf #${ticket.createdBy}`
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-hairline pt-6" aria-label={title}>
      <h3 className="text-base font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Note({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4">
      <h4 className="text-sm font-bold">{title}</h4>
      <p className="mt-2 text-sm break-words whitespace-pre-wrap text-ink-soft">{text}</p>
    </div>
  )
}

/**
 * Everything about one ticket, for the Supervisor: read-only apart from the assignment.
 * Remount per ticket; raise `version` to load it again after a change.
 */
export function TicketDetailModal({
  ticketId,
  version,
  now,
  onAssign,
  onClose,
}: {
  ticketId: string
  version: number
  now: number
  onAssign: (ticket: EscalationTicket) => void
  onClose: () => void
}) {
  const id = useId()
  const detail = useResource(`supervisor-ticket:${ticketId}:${version}`, (signal) => getTicket(ticketId, signal), {
    pollMs: 30_000,
    keepPrevious: true,
  })
  const ticket = detail.data
  // null when cancelled: such a ticket has no SLA clock and cannot be assigned.
  const card = ticket ? toEscalationTicket(ticket) : null
  const clock = card && card.status !== 'COMPLETED' ? ticketClock(card, now) : null
  const status = ticket && TICKET_STATUS[ticket.status]

  return (
    <Modal open onClose={onClose} labelledBy={id} className="max-w-3xl">
      <div className="relative flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="min-w-0">
            <h2 id={id} className="text-xl font-bold">Detail tiket</h2>
            <p className="mt-1 text-xs break-all text-ink-soft tabular-nums">{ticketId}</p>
          </div>
          <Button onClick={onClose} data-autofocus size="sm">Tutup</Button>
        </div>

        {/* Only the content scrolls. The right and bottom margins keep the scrollbar clear of the rounded corners. */}
        <div
          role="region"
          aria-label="Isi detail tiket"
          tabIndex={0}
          className="mr-2 mb-4 min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain rounded-lg pt-5 pr-3 pb-6 pl-5 [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none focus-visible:ring-inset sm:pr-5 sm:pl-7"
        >
          <ResourceNotice resource={detail} what="detail tiket" />
          {ticket && (
            <>
              <div className="rounded-2xl border border-hairline p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {status && <Pill tone={status.tone} dot>{status.label}</Pill>}
                  <Pill tone={TICKET_PRIORITY_TONE[ticket.priority]}>Prioritas {ticketPriorityLabel(ticket.priority).toLowerCase()}</Pill>
                  {clock && <Pill tone={clock.tone}>{clock.label}</Pill>}
                </div>
                <p className="mt-3 text-[15px] leading-5.5 font-bold break-words">{ticket.subject}</p>
                <dl className={`mt-4 border-t border-hairline pt-4 ${DATA_GRID}`}>
                  <DataItem label="Kategori" value={categoryLabel(ticket.category)} />
                  <DataItem label="Batas SLA" value={dateTime(ticket.slaDueAt)} />
                  <DataItem label="Dibuat" value={dateTime(ticket.createdAt)} />
                  {ticket.resolvedAt
                    ? <DataItem label="Diselesaikan" value={dateTime(ticket.resolvedAt)} />
                    : <DataItem label="Terakhir diperbarui" value={dateTime(ticket.updatedAt)} />}
                </dl>
              </div>

              <section className="flex flex-col gap-4" aria-label="Orang terkait">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-bold">Orang terkait</h3>
                  {card && card.status !== 'COMPLETED' && (
                    <Button variant={card.assigneeId ? 'outline' : 'primary'} size="sm" onClick={() => onAssign(card)}>
                      {card.assigneeId ? 'Pindahkan ke staf lain' : 'Tugaskan staf'}
                    </Button>
                  )}
                </div>
                <dl className={DATA_GRID}>
                  <DataItem label="Nasabah" value={ticket.customer?.fullName ?? 'Tamu'} />
                  <DataItem label="Kontak" value={[maskCif(ticket.customer?.cif), maskPhone(ticket.contactPhone)].filter(Boolean).join(' · ') || '—'} />
                  <DataItem label="Pembuat tiket" value={creatorOf(ticket)} />
                  <DataItem label="Penanggung jawab" value={ticket.assignedTo?.fullName ?? 'Belum ditugaskan'} />
                </dl>
              </section>

              <Section title="Keterangan">
                <Note title="Deskripsi" text={ticket.description?.trim() || 'Tidak ada deskripsi.'} />
                {ticket.resolutionNotes?.trim() && <Note title="Catatan penyelesaian" text={ticket.resolutionNotes.trim()} />}
              </Section>

              <Section title="Panggilan asal">
                {ticket.callUuid ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline px-4 py-3">
                    <p className="min-w-0 flex-1 basis-48 font-mono text-xs break-all text-ink-soft">{ticket.callUuid}</p>
                    <Link
                      to={supervisorCallPath(ticket.callUuid)}
                      className="inline-flex h-9.5 items-center rounded-full border border-hairline px-4 text-[13px] font-bold text-[#c2540a] hover:bg-surface focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
                    >
                      Lihat detail panggilan
                    </Link>
                  </div>
                ) : (
                  <p className="text-sm text-ink-soft">Tiket ini tidak berasal dari panggilan.</p>
                )}
              </Section>

              <Section title="Riwayat tiket">
                {ticket.events.length
                  ? <TicketEventList events={ticket.events} />
                  : <p className="text-sm text-ink-soft">Belum ada riwayat.</p>}
              </Section>
            </>
          )}
        </div>
        {/* Fades the last visible line instead of cutting it; right-6 leaves the scrollbar uncovered. */}
        <div aria-hidden="true" className="pointer-events-none absolute right-6 bottom-4 left-5 h-8 bg-linear-to-t from-white to-transparent sm:left-7" />
      </div>
    </Modal>
  )
}
