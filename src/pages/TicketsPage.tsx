import { useState, type ReactNode } from 'react'
import { addTicketNote, getTicket, updateTicket } from '../api/endpoints'
import { errorMessage } from '../api/http'
import { toTicket } from '../api/mappers'
import { Card } from '../components/atoms'
import { ChipGroup, DataNotice } from '../components/molecules'
import { TicketDetail, TicketList } from '../components/organisms/tickets'
import { ListDetailTemplate, PageTemplate } from '../components/templates'
import { useResource } from '../hooks/useResource'
import { TICKET_STATUS } from '../lib/tones'
import type { Ticket, TicketStatus } from '../types'

// "Ticket" page: the agent's Mini-Tickets (GET/PATCH /api/tickets, POST /api/tickets/:no/notes).

type Filter = 'open' | TicketStatus | 'all'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'open', label: 'Terbuka' },
  { value: 'CREATED', label: 'Dibuat' },
  { value: 'IN_PROGRESS', label: 'Diproses' },
  { value: 'WAITING_CUSTOMER', label: 'Butuh konfirmasi' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'all', label: 'Semua' },
]

const isOpen = (t: Ticket) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
const matches = (filter: Filter) => (t: Ticket) => (filter === 'all' ? true : filter === 'open' ? isOpen(t) : t.status === filter)

export function TicketsPage({
  tickets,
  notice,
  onChanged,
  notify,
}: {
  tickets: Ticket[]
  /** Loading / error line for the list. */
  notice?: ReactNode
  /** Reload the list after a change. */
  onChanged: () => void
  notify: (message: string) => void
}) {
  const [filter, setFilter] = useState<Filter>('open')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const visible = tickets.filter(matches(filter))
  const listed = tickets.find((t) => t.id === selectedId) ?? visible[0] ?? null
  // Id read outside the loader: the React Compiler would otherwise read `listed.id` on every render.
  const listedId = listed?.id ?? null
  const detail = useResource(listedId ? `ticket:${listedId}` : null, (signal) => getTicket(listedId ?? '', signal))
  const selected = detail.data ? toTicket(detail.data) : listed

  /** Runs one change against the backend, then refreshes the detail and the list. */
  async function change(run: () => Promise<unknown>, success: string) {
    setBusy(true)
    try {
      await run()
      notify(success)
      detail.reload()
      onChanged()
      return true
    } catch (e) {
      notify(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageTemplate
      title="Tiket follow-up"
      description="Mini-Ticket yang Anda buat atau ditugaskan ke Anda. Status yang berubah dikirim sebagai notifikasi ke aplikasi wondr nasabah."
    >
      {notice}
      <ChipGroup
        options={FILTERS.map((f) => ({ ...f, count: tickets.filter(matches(f.value)).length }))}
        value={filter}
        onChange={setFilter}
        label="Filter status tiket"
      />
      <ListDetailTemplate
        list={<TicketList tickets={visible} selectedId={selected?.id ?? null} onSelect={setSelectedId} />}
        detail={
          selected ? (
            <div className="flex flex-col gap-3">
              <DataNotice loading={false} error={detail.error ? errorMessage(detail.error) : null} onRetry={detail.reload} what="detail tiket" />
              <TicketDetail
                key={selected.id}
                ticket={selected}
                busy={busy}
                onChangeStatus={(status, resolutionNotes) =>
                  change(
                    () => updateTicket(selected.id, { status, resolutionNotes }),
                    `${selected.id} → ${TICKET_STATUS[status].label}`,
                  )
                }
                onAddNote={(text, visibility) =>
                  change(
                    () => addTicketNote(selected.id, text, visibility === 'public'),
                    visibility === 'public' ? 'Catatan publik terkirim ke nasabah' : 'Catatan internal disimpan',
                  )
                }
              />
            </div>
          ) : (
            <Card className="items-center justify-center py-20 text-sm text-ink-soft">Pilih tiket untuk melihat detail.</Card>
          )
        }
      />
    </PageTemplate>
  )
}
