import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { Button, Card } from '../components/atoms'
import { ChipGroup, LoadingSkeleton } from '../components/molecules'
import { TicketDetail, TicketList } from '../components/organisms/tickets'
import { ListDetailTemplate, PageTemplate } from '../components/templates'
import type { ConsoleActions } from '../hooks/useAgentConsole'
import type { Ticket, TicketStatus } from '../types'
import { isOpenTicket, type TicketFilter } from '../utilities/tickets'

// "Ticket" page: the agent's Mini-Tickets (Features.md › Mini-Ticket System).

type Filter = TicketFilter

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

const matches = (filter: Filter) => (t: Ticket) => (filter === 'all' ? true : filter === 'open' ? isOpenTicket(t) : t.status === filter)

export function TicketsPage({
  staffId,
  tickets,
  actions,
  notify,
  loading = false,
  unavailable = false,
  notice,
  pendingActions = new Map(),
  filter: activeFilter,
  onFilterChange,
  selectedId: activeId,
  onSelect,
  pageInfo,
  onPageChange,
}: {
  staffId: number
  tickets: Ticket[]
  actions: ConsoleActions
  notify: (message: string) => void
  loading?: boolean
  unavailable?: boolean
  notice?: ReactNode
  pendingActions?: ReadonlyMap<string, string>
  filter?: TicketFilter
  onFilterChange?: (filter: TicketFilter) => void
  /** The open ticket when the caller keeps it, e.g. in the URL; it also clears it on a filter or page change. */
  selectedId?: string | null
  onSelect?: (id: string) => void
  pageInfo?: { total: number; page: number; pageSize: number }
  onPageChange?: (page: number) => void
}) {
  const [localFilter, setLocalFilter] = useState<Filter>('open')
  const filter = activeFilter ?? localFilter
  const [localId, setSelectedId] = useState<string | null>(null)
  const selectedId = activeId === undefined ? localId : activeId

  const visible = tickets.filter(matches(filter))
  const selected = visible.find((t) => t.id === selectedId) ?? visible[0] ?? null
  const currentId = selected?.id
  const openTicket = useEffectEvent((id: string) => { void actions.openTicket(id) })
  useEffect(() => {
    if (currentId) openTicket(currentId)
  }, [currentId])

  // Opened for one ticket: the browser keeps the previous page's scroll position, so go to that ticket.
  const detail = useRef<HTMLDivElement>(null)
  const reveal = useRef(Boolean(activeId))
  useEffect(() => {
    if (!currentId || !reveal.current) return
    reveal.current = false
    // Below 1024 px the detail sits under the list (ListDetailTemplate).
    if (window.innerWidth < 1024) detail.current?.scrollIntoView()
    else if (window.scrollY > 0) window.scrollTo(0, 0)
  }, [currentId])

  return (
    <PageTemplate
      title="Tiket follow-up"
      description="Mini-Ticket yang Anda buat. Nasabah dapat melihat status dan catatan publik di detail tiket."
    >
      {notice}
      <ChipGroup
        options={FILTERS.map((f) => ({ ...f, count: activeFilter === undefined ? tickets.filter(matches(f.value)).length : f.value === filter ? pageInfo?.total : undefined }))}
        value={filter}
        onChange={(value) => { setSelectedId(null); setLocalFilter(value); onFilterChange?.(value) }}
        label="Filter status tiket"
      />
      {pageInfo && onPageChange && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-soft">Menampilkan {visible.length} dari {pageInfo.total} tiket · Halaman {pageInfo.page}</p>
          <div className="flex gap-2">
            <Button size="sm" disabled={loading || pageInfo.page <= 1} onClick={() => { setSelectedId(null); onPageChange(pageInfo.page - 1) }}>Sebelumnya</Button>
            <Button size="sm" disabled={loading || pageInfo.page * pageInfo.pageSize >= pageInfo.total} onClick={() => { setSelectedId(null); onPageChange(pageInfo.page + 1) }}>Berikutnya</Button>
          </div>
        </div>
      )}
      <ListDetailTemplate
        list={loading ? <Card><LoadingSkeleton message="Memuat daftar tiket…" /></Card> : unavailable ? <Card><p className="text-sm text-ink-soft">Daftar tiket belum dapat dimuat.</p></Card> : <TicketList tickets={visible} selectedId={selected?.id ?? null} onSelect={(id) => { if (id === currentId) void actions.openTicket(id); setSelectedId(id); onSelect?.(id) }} />}
        detail={
          selected ? (
            <div ref={detail} className="scroll-mt-4"><TicketDetail
              key={`${selected.id}:${selected.status}:${selected.assignedTo?.id ?? ''}`}
              statusLocked={Boolean(selected.assignedTo && selected.assignedTo.id !== staffId)}
              pendingAction={pendingActions.get(`ticket:${selected.id}`)}
              ticket={selected}
              onChangeStatus={async (status, details) => {
                if (!await actions.updateTicket(selected.id, selected.status, status, details)) return false
                notify(statusNotice(selected.id, status))
                return true
              }}
              onAddNote={async (text, visibility) => {
                if (!await actions.addTicketNote(selected.id, text, visibility)) return false
                notify(visibility === 'public' ? 'Catatan publik terkirim ke nasabah' : 'Catatan internal disimpan')
                return true
              }}
            /></div>
          ) : (
            <Card className="items-center justify-center py-20 text-sm text-ink-soft">{loading ? <LoadingSkeleton message="Memuat tiket…" /> : 'Pilih tiket untuk melihat detail.'}</Card>
          )
        }
      />
    </PageTemplate>
  )
}
