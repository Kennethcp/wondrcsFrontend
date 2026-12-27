import { lazy, Suspense, useState } from 'react'
import { useWorkspaceSearch } from '../hooks/useWorkspaceSearch'
import { useHistoryRoute } from '../hooks/useHistoryRoute'
import { agentRoutes, useWorkspacePage } from '../utilities/routing/workspaceRoutes'
import { listCalls } from '../api/endpoints'
import { useResource } from '../hooks/useResource'
import { useHistorySearch } from '../hooks/useHistorySearch'
import { usePerformanceData } from '../hooks/usePerformanceData'
import type { PeriodKey } from '../types'
import { useWorkspacePreferencesStore } from '../stores/workspacePreferencesStore'
import { DEFAULT_HISTORY_QUERY, summarizeTodayCalls } from '../utilities/agentHistory'
import { LoadingSkeleton, ResourceNotice, Toast } from '../components/molecules'
import { IncomingCallModal } from '../components/organisms/call'
import { AvailabilityBar, CallBanner, Header, type NavItem } from '../components/organisms/console'
import { ConsoleTemplate } from '../components/templates'
import type { Session } from '../utilities/api/staffApi'
import { RING_SECONDS, WRAP_UP_SECONDS, useAgentConsole } from '../hooks/useAgentConsole'
import { useIncomingCallAlert } from '../hooks/useIncomingCallAlert'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useNow } from '../hooks/useNow'
import { CALLER_MODE_LABEL, categoryLabel } from '../utilities/labels'
import { formatClock, secondsSince, timeOfDay } from '../utilities/time'
import { initialsOf } from '../utilities/people'
import { isOpenTicket, type TicketFilter } from '../utilities/tickets'
import { isSameDay } from '../utilities/date'
import { ActiveCallPage } from './ActiveCallPage'
import { HistoryPage } from './HistoryPage'
import { HomePage } from './HomePage'
import { TicketsPage } from './TicketsPage'
import { WrapUpPage } from './WrapUpPage'

function greetingFor(date: Date) {
  const hour = date.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const MyPerformancePage = lazy(() => import('./MyPerformancePage').then((module) => ({ default: module.MyPerformancePage })))

/** Signed-in Agent Console: owns the console state and picks the page to show. */
export function AgentConsolePage({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const [page, setPage] = useWorkspacePage<NavItem>(agentRoutes, 'Halaman Utama')
  const now = useNow()
  const historyRoute = useHistoryRoute(agentRoutes.Riwayat)
  const historyFilters = historyRoute.hasFilters ? historyRoute.filters : null
  const setHistoryFilters = historyRoute.setFilters
  const [monthExplore, setMonthExplore] = useState(false)
  const url = useWorkspaceSearch()
  const ticketFilter = url.option<TicketFilter>('status', ['all', 'open', 'CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'COMPLETED', 'CANCELLED'], 'open')
  const ticketPage = url.page()
  // Kept out of the URL because it can be a customer's name; cleared on leaving, so a ticket opened from Beranda is not filtered out.
  const [ticketQuery, setTicketQuery] = useState('')
  if (page !== 'Ticket' && ticketQuery) setTicketQuery('')
  const ticketSearch = useDebouncedValue(ticketQuery.trim())
  const { state, historyResource, historyPartial, historyTotal, ticketsLoading, ticketResource, ticketPageItems, ticketList, pendingActions, actions, error, clearError, audioReady } = useAgentConsole(session, page === 'Halaman Utama' || page === 'Ticket', now, page === 'Ticket' ? ticketFilter : 'mine', page === 'Ticket' ? ticketPage : 1, page === 'Ticket' ? ticketSearch : '')
  const search = useHistorySearch({
    filters: page === 'Riwayat' && historyResource.data ? historyFilters ?? DEFAULT_HISTORY_QUERY : null,
    base: state.history, baseComplete: !historyPartial, agentId: session.staff.id,
  })
  const oldest = useResource(page === 'Riwayat' && monthExplore && historyPartial && historyTotal ? `agent-history-oldest-${historyTotal}` : null, async (signal) => {
    const result = await listCalls({ page: historyTotal ?? 1, pageSize: 1 }, signal)
    return result.items[0] ? Date.parse(result.items[0].queuedAt) : undefined
  })
  // Preserve today's console statistics and realtime records while displaying the matched history.
  const historyForPage = search.records
    ? [...new Map([...search.records, ...state.history].map((record) => [record.id, record])).values()]
    : state.history
  const agent = {
    name: session.staff.fullName, id: session.staff.agent?.employeeCode ?? '',
    initials: initialsOf(session.staff.fullName, 'first-two'),
  }
  const [notice, setNotice] = useState<string | null>(null)
  const [testingAudio, setTestingAudio] = useState(false)
  const preferredPeriod = useWorkspacePreferencesStore((state) => state.reportPeriod.AGENT)
  const performancePeriod = url.option<PeriodKey>('period', ['today', 'week', 'month'], preferredPeriod)
  const setReportPeriod = useWorkspacePreferencesStore((state) => state.setReportPeriod)
  const setPerformancePeriod = (period: PeriodKey) => { setReportPeriod('AGENT', period); url.update({ period }) }
  const performance = usePerformanceData('AGENT', page === 'Performa', performancePeriod, now)

  const { call, status } = state
  const phase = call?.phase
  const inCall = phase === 'active' || phase === 'wrapUp'

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 2800)
  }

  const statusSeconds = secondsSince(state.statusSince, now)
  const ringElapsed = call ? secondsSince(call.ringAt, now) : 0
  const ringLeft = Math.max(0, RING_SECONDS - ringElapsed)
  // Silent as soon as the agent answers or rejects, without waiting for the server.
  const ringing = phase === 'ringing' && call && ringLeft > 0 && !pendingActions.has('call-action') ? call : null
  useIncomingCallAlert(ringing?.uuid ?? null, ringing ? `${categoryLabel(ringing.caller.category)} · ${CALLER_MODE_LABEL[ringing.caller.mode]}` : '')
  const callSeconds = call?.answeredAt ? secondsSince(call.answeredAt, call.endedAt ?? now) : 0
  const wrapLeft = call?.endedAt ? Math.max(0, WRAP_UP_SECONDS - secondsSince(call.endedAt, now)) : WRAP_UP_SECONDS

  const today = summarizeTodayCalls(state.history, now)
  const summary = {
    total: today.total,
    completed: today.completed,
    aht: today.aht,
    ticketsCreated: ticketsLoading || ticketResource.error ? null : ticketPageItems.filter((ticket) => isSameDay(ticket.createdAt, now)).length,
    ticketsPartial: Boolean(ticketList && ticketList.total > ticketPageItems.length),
  }

  const stats = [
    { label: 'Routing', value: 'Longest-idle' },
    {
      label: status === 'available' ? 'Idle' : status === 'away' ? 'Away' : 'Offline',
      value: call ? '00:00' : formatClock(statusSeconds),
    },
    { label: 'Panggilan hari ini', value: String(today.total) },
    { label: 'AHT', value: summary.aht },
  ]

  let content
  if (page === 'Riwayat') {
    content = <HistoryPage
      history={historyForPage}
      agentId={session.staff.id}
      ready={historyResource.data !== undefined || historyForPage.length > 0}
      now={now}
      partial={!search.complete}
      filters={historyRoute.filters}
      onFiltersChange={setHistoryFilters}
      selectedId={historyRoute.selectedId}
      onOpenDetail={historyRoute.openDetail}
      onCloseDetail={historyRoute.closeDetail}
      onMonthExplore={() => setMonthExplore(true)}
      oldestMonth={oldest.data}
      onLoadMore={search.canLoadMore ? search.loadMore : !historyFilters && historyPartial && state.history.length < 15 ? () => setHistoryFilters(DEFAULT_HISTORY_QUERY) : undefined}
      notice={<><ResourceNotice resource={search.resource} what="hasil filter riwayat" /><ResourceNotice resource={oldest} what="pilihan bulan" /></>}
    />
  } else if (page === 'Ticket') {
    content = <TicketsPage
      staffId={session.staff.id}
      tickets={ticketPageItems}
      filter={ticketFilter}
      onFilterChange={(filter) => url.update({ status: filter, page: null, ticket: null })}
      query={ticketQuery}
      onQueryChange={(query) => { setTicketQuery(query); url.update({ page: null, ticket: null }) }}
      selectedId={url.text('ticket')}
      onSelect={(id) => url.update({ ticket: id })}
      pageInfo={ticketList}
      onPageChange={(page) => url.update({ page, ticket: null })}
      loading={ticketsLoading}
      unavailable={Boolean(ticketResource.error) && !ticketList}
      notice={ticketResource.error ? <ResourceNotice resource={ticketResource} what="daftar tiket" /> : undefined}
      pendingActions={pendingActions}
      actions={actions}
      notify={notify}
    />
  } else if (page === 'Performa') {
    content = <Suspense fallback={<LoadingSkeleton message="Memuat halaman performa…" layout="chart" />}><MyPerformancePage agent={agent} period={performancePeriod} onPeriodChange={setPerformancePeriod} data={performance.data}
      notice={<ResourceNotice resource={performance} what="data performa" layout="chart" />} notify={notify} /></Suspense>
  } else if (call && phase === 'active') {
    content = <ActiveCallPage key={call.uuid} audioReady={audioReady} call={call} durationSeconds={callSeconds} tickets={state.tickets} pendingActions={pendingActions} actions={actions} notify={notify} />
  } else if (call && phase === 'wrapUp') {
    content = <WrapUpPage key={call.uuid} call={call} secondsLeft={wrapLeft} pendingActions={pendingActions} actions={actions} notify={notify} />
  } else {
    content = (
      <HomePage
        agentId={session.staff.id}
        greeting={`${greetingFor(new Date(now))}, ${agent.name.split(' ')[0]}`}
        status={status}
        statusSeconds={statusSeconds}
        statusSince={timeOfDay(state.statusSince)}
        summary={summary}
        ticketsLoading={ticketsLoading}
        ticketsError={Boolean(ticketResource.error)}
        historyLoading={historyResource.loading && historyResource.data === undefined}
        historyError={Boolean(historyResource.error) && historyResource.data === undefined}
        ticketNotice={ticketResource.error ? <ResourceNotice resource={ticketResource} what="tiket follow-up" /> : undefined}
        statusPending={pendingActions.has('availability')}
        testingAudio={testingAudio}
        recentCalls={today.calls.slice(0, 6)}
        tickets={ticketPageItems.filter(isOpenTicket)}
        onTestAudio={async () => {
          if (testingAudio) return
          setTestingAudio(true)
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            stream.getTracks().forEach((track) => track.stop())
            notify('Mikrofon dapat diakses.')
          } catch {
            notify('Mikrofon tidak dapat diakses.')
          } finally {
            setTestingAudio(false)
          }
        }}
        onToggleBreak={() => actions.setStatus(status === 'available' ? 'away' : 'available')}
        onOpenHistory={() => setPage('Riwayat')}
        onOpenTickets={() => setPage('Ticket')}
      />
    )
  }

  return (
    <ConsoleTemplate
      header={<Header agent={agent} onSignOut={onLogout} />}
      statusBar={
        <AvailabilityBar status={status} onChange={actions.setStatus} pending={pendingActions.has('availability')} phase={phase} wrapUpSecondsLeft={wrapLeft} stats={stats} />
      }
      banner={
        inCall &&
        page !== 'Halaman Utama' &&
        call && (
          <CallBanner
            message={
              phase === 'active'
                ? `Panggilan aktif dengan ${call.caller.name} · ${formatClock(callSeconds)}`
                : `Wrap-up ${call.caller.name} · sisa ${formatClock(wrapLeft)}`
            }
            onReturn={() => setPage('Halaman Utama')}
          />
        )
      }
      overlays={
        <>
          <IncomingCallModal
            caller={phase === 'ringing' && call ? call.caller : null}
            secondsLeft={ringLeft}
            waitSeconds={(call?.caller.queueWaitSeconds ?? 0) + ringElapsed}
            pendingAction={pendingActions.get('call-action')}
            onAnswer={() => {
              actions.answer()
              setPage('Halaman Utama')
            }}
            onReject={actions.reject}
          />
          <Toast message={notice} placement={phase === 'active' && page === 'Halaman Utama' ? 'top' : 'bottom'} />
          {error && <div role="alert" className="fixed bottom-4 left-4 right-4 z-100 break-words rounded-xl sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-md bg-white p-4 shadow-xl">{error} <button type="button" onClick={clearError} aria-label="Tutup pesan">×</button></div>}
        </>
      }
    >
      {(page === 'Riwayat' || (page === 'Halaman Utama' && !inCall)) && (historyResource.loading || Boolean(historyResource.error)) && (
        <div className="mb-4"><ResourceNotice resource={historyResource} what="riwayat panggilan" /></div>
      )}
      {content}
    </ConsoleTemplate>
  )
}
