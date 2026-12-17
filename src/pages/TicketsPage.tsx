import { useState } from 'react'
import { Card } from '../components/atoms'
import { ChipGroup } from '../components/molecules'
import { TicketDetail, TicketList } from '../components/organisms/tickets'
import { ListDetailTemplate, PageTemplate } from '../components/templates'
import type { ConsoleActions } from '../hooks/useAgentConsole'
import type { Ticket, TicketStatus } from '../types'

// "Ticket" page: the agent's Mini-Tickets (Features.md › Mini-Ticket System).

type Filter = 'open' | TicketStatus | 'all'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'open', label: 'Terbuka' },
  { value: 'CREATED', label: 'Dibuat' },
  { value: 'IN_PROGRESS', label: 'Diproses' },
  { value: 'WAITING_CUSTOMER', label: 'Butuh konfirmasi' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'all', label: 'Semua' },
]

const STATUS_NOTICE: Record<TicketStatus, string> = {
  CREATED: 'dibuat',
  IN_PROGRESS: 'sedang diproses',
  WAITING_CUSTOMER: 'menunggu konfirmasi nasabah. Permintaan terkirim ke aplikasi nasabah',
  COMPLETED: 'selesai',
  CANCELLED: 'dibatalkan',
}

const statusNotice = (id: string, status: TicketStatus) => `Tiket ${id} ${STATUS_NOTICE[status]}.`

const isOpen = (t: Ticket) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
const matches = (filter: Filter) => (t: Ticket) => (filter === 'all' ? true : filter === 'open' ? isOpen(t) : t.status === filter)

export function TicketsPage({
  staffId,
  tickets,
  actions,
  notify,
}: {
  staffId: number
  tickets: Ticket[]
  actions: ConsoleActions
  notify: (message: string) => void
}) {
  const [filter, setFilter] = useState<Filter>('open')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const visible = tickets.filter(matches(filter))
  const selected = tickets.find((t) => t.id === selectedId) ?? visible[0] ?? null

  return (
    <PageTemplate
      title="Tiket follow-up"
      description="Mini-Ticket yang Anda buat. Nasabah dapat melihat status dan catatan publik di detail tiket."
    >
      <ChipGroup
        options={FILTERS.map((f) => ({ ...f, count: tickets.filter(matches(f.value)).length }))}
        value={filter}
        onChange={setFilter}
        label="Filter status tiket"
      />
      <ListDetailTemplate
        list={<TicketList tickets={visible} selectedId={selected?.id ?? null} onSelect={(id) => { setSelectedId(id); void actions.openTicket(id) }} />}
        detail={
          selected ? (
            <TicketDetail
              key={`${selected.id}:${selected.status}:${selected.assignedTo?.id ?? ''}`}
              statusLocked={Boolean(selected.assignedTo && selected.assignedTo.id !== staffId)}
              ticket={selected}
              onChangeStatus={async (status, details) => {
                if (!await actions.updateTicket(selected.id, selected.status, status, details)) return false
                notify(statusNotice(selected.id, status))
                return true
              }}
              onAddNote={async (text, visibility) => {
                if (!await actions.addTicketNote(selected.id, text, visibility)) return
                notify(visibility === 'public' ? 'Catatan publik terkirim ke nasabah' : 'Catatan internal disimpan')
              }}
            />
          ) : (
            <Card className="items-center justify-center py-20 text-sm text-ink-soft">Pilih tiket untuk melihat detail.</Card>
          )
        }
      />
    </PageTemplate>
  )
}
