import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { Button, Card, TextInput } from '../components/atoms'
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
  query = '',
  onQueryChange,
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
  query?: string
  /** Shows the search box; the caller loads the matching tickets. */
  onQueryChange?: (query: string) => void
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

  const searching = query.trim() !== ''
  const changeFilter = (value: Filter) => { setSelectedId(null); setLocalFilter(value); onFilterChange?.(value) }
  const visible = tickets.filter(matches(filter))
  // While another page loads, `tickets` still holds the previous one: open nothing from it.
  const selected = loading ? null : visible.find((t) => t.id === selectedId) ?? visible[0] ?? null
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

  const list = useRef<HTMLDivElement>(null)
  const totalPages = pageInfo ? Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize)) : 1
  const changePage = (next: number) => {
    setSelectedId(null)
    onPageChange?.(next)
    // From the buttons under the list: start the new page at its first ticket.
    if (list.current && list.current.getBoundingClientRect().top < 0) list.current.scrollIntoView()
  }
  const pageButton = (label: string, next: number, disabled: boolean) => (
    <Button size="sm" disabled={loading || disabled} onClick={() => changePage(next)}>{label}</Button>
  )
  const previousButton = pageInfo && pageButton('Sebelumnya', pageInfo.page - 1, pageInfo.page <= 1)
  const nextButton = pageInfo && pageButton('Berikutnya', pageInfo.page + 1, pageInfo.page >= totalPages)

  return (
    <PageTemplate
      title="Tiket follow-up"
      description={`${filter === 'all' ? 'Tiket dari semua Agent. Status hanya dapat diubah oleh penanggung jawabnya.' : filter === 'CREATED' ? 'Tiket berstatus Dibuat yang ditugaskan kepada Anda atau Anda buat dan belum ditugaskan.' : filter === 'open' ? 'Tiket berstatus Dibuat, Diproses, dan Butuh konfirmasi yang ditugaskan kepada Anda, termasuk yang Anda buat dan belum ditugaskan.' : 'Tiket yang ditugaskan kepada Anda.'} Nasabah dapat melihat status dan catatan publik di detail tiket.`}
    >
      {notice}
      <ChipGroup
        options={FILTERS.map((f) => ({ ...f, count: activeFilter === undefined ? tickets.filter(matches(f.value)).length : f.value === filter ? pageInfo?.total : undefined }))}
        value={filter}
        onChange={changeFilter}
        label="Filter status tiket"
      />
      {onQueryChange && (
        <TextInput
          type="search"
          aria-label="Cari tiket"
          placeholder="Cari nomor tiket, judul, atau nama nasabah"
          maxLength={150}
          value={query}
          onChange={(event) => { setSelectedId(null); onQueryChange(event.target.value) }}
          className="h-11 max-w-lg bg-white"
        />
      )}
      {pageInfo && onPageChange && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-soft" aria-live="polite">Menampilkan {visible.length} dari {pageInfo.total} tiket · Halaman {pageInfo.page}</p>
          <div className="flex gap-2">
            {previousButton}
            {nextButton}
          </div>
        </div>
      )}
      <ListDetailTemplate
        list={<div ref={list} className="scroll-mt-4">{loading && visible.length === 0 ? <Card><LoadingSkeleton message="Memuat daftar tiket…" /></Card> : unavailable ? <Card><p className="text-sm text-ink-soft">Daftar tiket belum dapat dimuat.</p></Card> : visible.length === 0 && searching ? (
          <Card className="items-center gap-4 py-10 text-center">
            <p className="text-sm text-ink-soft">Tidak ada tiket yang cocok dengan “{query.trim()}”{filter === 'all' ? '' : ' di filter ini'}.</p>
            {filter !== 'all' && <Button size="sm" onClick={() => changeFilter('all')}>Cari di semua tiket</Button>}
          </Card>
        ) : <TicketList tickets={visible} ownersFor={filter === 'all' ? staffId : undefined} selectedId={selected?.id ?? null} onSelect={(id) => { if (id === currentId) void actions.openTicket(id); setSelectedId(id); onSelect?.(id) }} loading={loading} footer={pageInfo && onPageChange && (
          <nav aria-label="Halaman daftar tiket" className="flex flex-wrap items-center justify-center gap-2 border-t border-hairline pt-4 pb-1">
            {previousButton}
            <span className="text-sm text-ink-soft tabular-nums" aria-label={`Halaman ${pageInfo.page} dari ${totalPages}`}>{pageInfo.page} / {totalPages}</span>
            {nextButton}
          </nav>
        )} />}</div>}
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
