import { useWorkspaceSearch } from '../../hooks/useWorkspaceSearch'
import { useState } from 'react'
import { updateTicket } from '../../api/endpoints'
import { errorMessage } from '../../api/http'
import { toEscalationTicket, toFloorAgent } from '../../api/mappers'
import { TextInput } from '../../components/atoms'
import { ChipGroup, ResourceNotice } from '../../components/molecules'
import { AssignTicketModal, TicketBoard, TicketDetailModal, type AssignableAgent } from '../../components/organisms/escalation'
import { PageTemplate } from '../../components/templates'
import type { SupervisorLive } from '../../hooks/useSupervisorLive'
import { FLOOR_STATUS_LABEL, TICKET_CATEGORY_LABEL } from '../../utilities/labels'
import { FLOOR_STATUS, floorView } from '../../utilities/supervisor'
import type { EscalationTicket, TicketCategory } from '../../types'

// Built from Dashboard - Copy.figcraft › "Supervisor – Tiket & SLA Board".
// Data: GET /api/tickets (open and completed statuses), GET /api/tickets/:no for the detail; assign = PATCH /api/tickets/:no { assignedTo }.

type CategoryFilter = TicketCategory | 'all'

const FILTERS = [
  { value: 'all', label: 'Semua kategori' },
  { value: 'FRAUD_INVESTIGATION', label: TICKET_CATEGORY_LABEL.FRAUD_INVESTIGATION },
  { value: 'CARD_REPLACEMENT', label: TICKET_CATEGORY_LABEL.CARD_REPLACEMENT },
  { value: 'TRANSACTION_DISPUTE', label: TICKET_CATEGORY_LABEL.TRANSACTION_DISPUTE },
  { value: 'LOGIN_ISSUE', label: TICKET_CATEGORY_LABEL.LOGIN_ISSUE },
  { value: 'GENERAL', label: TICKET_CATEGORY_LABEL.GENERAL },
] as const

export function TicketSlaPage({ live, now, notify }: { live: SupervisorLive; now: number; notify: (message: string) => void }) {
  const url = useWorkspaceSearch()
  const filter = url.option<CategoryFilter>('category', FILTERS.map((item) => item.value), 'all')
  const setFilter = (category: CategoryFilter) => url.update({ category })
  const [query, setQuery] = useState('')
  const openId = url.text('ticket')
  const [detailVersion, setDetailVersion] = useState(0)
  const [assignTarget, setAssignTarget] = useState<EscalationTicket | null>(null)
  const [busy, setBusy] = useState(false)

  const all = (live.tickets.data?.items ?? []).map(toEscalationTicket).filter((t): t is EscalationTicket => t !== null)
  const search = query.trim().toLowerCase()
  const tickets = all
    .filter((t) => filter === 'all' || t.category === filter)
    .filter((t) => !search || [t.id, t.subject, TICKET_CATEGORY_LABEL[t.category], t.category, t.assigneeName, t.assigneeId].join(' ').toLowerCase().includes(search))
  // The board's copy is the newest; a ticket opened from its address may not be on the board.
  const assigning = all.find((t) => t.id === assignTarget?.id) ?? assignTarget

  const agents: AssignableAgent[] = (live.snapshot.data?.snapshot.agents.roster ?? [])
    .map((r) => floorView(toFloorAgent(r), now))
    .filter((v) => v.status !== 'OFFLINE')
    .map((v) => ({
      away: v.status === 'AWAY',
      agent: v.agent,
      status: FLOOR_STATUS_LABEL[v.status],
      statusTone: FLOOR_STATUS[v.status].tone,
      openTickets: all.filter((t) => t.status !== 'COMPLETED' && t.assigneeId === v.agent.id).length,
    }))
    // Responsive agents with the lightest load first.
    .sort((a, b) => Number(a.away) - Number(b.away) || a.openTickets - b.openTickets)

  const assign = async (agentId: string) => {
    if (!assigning || busy) return
    const agent = agents.find((a) => a.agent.id === agentId)?.agent
    setBusy(true)
    try {
      await updateTicket(assigning.id, { assignedTo: Number(agentId) })
      notify(`${assigning.id} ${assigning.assigneeId ? 'dipindahkan' : 'ditugaskan'} ke ${agent?.name ?? `staf #${agentId}`}`)
      setAssignTarget(null)
      setDetailVersion((version) => version + 1)
      live.tickets.reload()
    } catch (e) {
      notify(`Gagal menugaskan tiket: ${errorMessage(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageTemplate
      title="Eskalasi tiket & SLA"
      description="Pantau tiket yang masih berjalan dan yang sudah selesai. Tekan tiket untuk melihat detailnya."
      actions={<ChipGroup options={FILTERS} value={filter} onChange={setFilter} label="Filter kategori tiket" size="sm" />}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TextInput
          type="search"
          aria-label="Cari tiket"
          placeholder="Cari nomor tiket, judul, kategori, atau agent"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 max-w-lg flex-1 basis-64 bg-white"
        />
        {live.tickets.data && <p className="text-xs text-ink-soft" aria-live="polite">{tickets.length} tiket{search ? ' ditemukan' : ''}</p>}
      </div>
      <ResourceNotice resource={live.tickets} what="tiket" />
      {live.tickets.data && <TicketBoard tickets={tickets} now={now} onAssign={setAssignTarget} onOpen={(t) => url.update({ ticket: t.id })} />}
      {openId && (
        <TicketDetailModal
          key={openId}
          ticketId={openId}
          version={detailVersion}
          now={now}
          onAssign={setAssignTarget}
          onClose={() => url.update({ ticket: null })}
        />
      )}
      <AssignTicketModal
        key={assignTarget?.id ?? 'none'}
        ticket={assigning}
        agents={agents}
        pending={busy}
        agentsLoading={live.snapshot.loading}
        agentsError={live.snapshot.error ? errorMessage(live.snapshot.error) : null}
        onRetryAgents={live.snapshot.reload}
        onClose={() => setAssignTarget(null)}
        onConfirm={assign}
      />
    </PageTemplate>
  )
}
