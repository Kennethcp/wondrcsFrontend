import { useState } from 'react'
import { useLocation } from 'react-router'
import { agentRoutes, useWorkspacePage } from '../lib/workspaceRoutes'
import { listCalls } from '../api/endpoints'
import { useResource } from '../hooks/useResource'
import { useHistorySearch } from '../hooks/useHistorySearch'
import { usePerformanceData } from '../hooks/usePerformanceData'
import type { PeriodKey } from '../types'
import { DEFAULT_HISTORY_QUERY, summarizeTodayCalls, type HistoryQuery } from '../utilities/agentHistory'
import { MyPerformancePage } from './MyPerformancePage'
import { Ticker } from '../components/atoms'
import { ResourceNotice, ToastOutlet } from '../components/molecules'
import { IncomingCallModal } from '../components/organisms/call'
import { AvailabilityBar, CallBanner, Header, type NavItem } from '../components/organisms/console'
import { ConsoleTemplate } from '../components/templates'
import type { Session } from '../lib/staffApi'
import { RING_SECONDS, WRAP_UP_SECONDS, useAgentConsole } from '../hooks/useAgentConsole'
import { useNow } from '../stores/clockStore'
import { useAuthStore } from '../stores/authStore'
import { notify } from '../stores/toastStore'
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

/** Signed-in Agent Console; the session comes from the auth store. */
export function AgentConsolePage() {
  const session = useAuthStore((state) => state.session)
  return session ? <AgentConsole session={session} /> : null
}

/** Owns the console state and picks the page to show. */
function AgentConsole({ session }: { session: Session }) {
  const signOut = useAuthStore((state) => state.signOut)
  const [page, setPage] = useWorkspacePage<NavItem>(agentRoutes, 'Halaman Utama')
  // Day-level values (today's statistics, greeting, history, performance) need the time once a
  // minute; the per-second timers below are wrapped in <Ticker> so only they re-render each second.
  const now = useNow(60_000)
  const { key: locationKey } = useLocation()
  const [historySelection, setHistorySelection] = useState<{ locationKey: string; filters: HistoryQuery } | null>(null)
  const historyFilters = historySelection?.locationKey === locationKey ? historySelection.filters : null
  const setHistoryFilters = (filters: HistoryQuery) => setHistorySelection({ locationKey, filters })
  const [monthExplore, setMonthExplore] = useState(false)
  const [ticketFilter, setTicketFilter] = useState<TicketFilter>('open')
  const [ticketPage, setTicketPage] = useState(1)
  const { state, historyResource, historyPartial, historyTotal, ticketsLoading, ticketPageItems, ticketList, pendingActions, actions, error, clearError, audioReady } = useAgentConsole(session, page === 'Halaman Utama' || page === 'Ticket', now, page === 'Ticket' ? ticketFilter : 'all', page === 'Ticket' ? ticketPage : 1)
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
  const [testingAudio, setTestingAudio] = useState(false)
  const [performancePeriod, setPerformancePeriod] = useState<PeriodKey>('week')
  const performance = usePerformanceData(page === 'Performa', performancePeriod, now, session.staff.id)

  const { call, status } = state
  const phase = call?.phase
  const inCall = phase === 'active' || phase === 'wrapUp'

  // Timers, computed at the time each <Ticker> passes in.
  const statusSecondsAt = (tick: number) => secondsSince(state.statusSince, tick)
  const ringElapsedAt = (tick: number) => (call ? secondsSince(call.ringAt, tick) : 0)
  const callSecondsAt = (tick: number) => (call?.answeredAt ? secondsSince(call.answeredAt, call.endedAt ?? tick) : 0)
  const wrapLeftAt = (tick: number) => (call?.endedAt ? Math.max(0, WRAP_UP_SECONDS - secondsSince(call.endedAt, tick)) : WRAP_UP_SECONDS)

  const today = summarizeTodayCalls(state.history, now)
  const summary = {
    total: today.total,
    completed: today.completed,
    aht: today.aht,
    ticketsCreated: ticketsLoading ? null : ticketPageItems.filter((ticket) => isSameDay(ticket.createdAt, now)).length,
    ticketsPartial: Boolean(ticketList && ticketList.total > ticketPageItems.length),
  }

  const statsAt = (tick: number) => [
    { label: 'Routing', value: 'Longest-idle' },
    {
      label: status === 'available' ? 'Idle' : status === 'away' ? 'Away' : 'Offline',
      value: call ? '00:00' : formatClock(statusSecondsAt(tick)),
    },
    { label: 'Panggilan hari ini', value: String(today.total) },
    { label: 'AHT', value: summary.aht },
  ]

  let content
  if (page === 'Riwayat') {
    content = <HistoryPage
      history={historyForPage}
      now={now}
      partial={!search.complete}
      onFiltersChange={setHistoryFilters}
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
      onFilterChange={(filter) => { setTicketFilter(filter); setTicketPage(1) }}
      pageInfo={ticketList}
      onPageChange={setTicketPage}
      loading={ticketsLoading}
      pendingActions={pendingActions}
      actions={actions}
    />
  } else if (page === 'Performa') {
    content = <MyPerformancePage agent={agent} period={performancePeriod} onPeriodChange={setPerformancePeriod} calls={performance.data?.calls} loadedAt={performance.data?.loadedAt ?? now}
      partial={performance.data?.partial} notice={<ResourceNotice resource={performance} what="data performa" />} />
  } else if (call && phase === 'active') {
    content = <Ticker key={call.uuid}>{(tick) => <ActiveCallPage audioReady={audioReady} call={call} durationSeconds={callSecondsAt(tick)} tickets={state.tickets} pendingActions={pendingActions} actions={actions} />}</Ticker>
  } else if (call && phase === 'wrapUp') {
    content = <Ticker key={call.uuid}>{(tick) => <WrapUpPage call={call} secondsLeft={wrapLeftAt(tick)} pendingActions={pendingActions} actions={actions} />}</Ticker>
  } else {
    content = (
      <Ticker>{(tick) => <HomePage
        greeting={`${greetingFor(new Date(now))}, ${agent.name.split(' ')[0]}`}
        status={status}
        statusSeconds={statusSecondsAt(tick)}
        statusSince={timeOfDay(state.statusSince)}
        summary={summary}
        ticketsLoading={ticketsLoading}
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
      />}</Ticker>
    )
  }

  return (
    <ConsoleTemplate
      header={<Header active={page} onNavigate={setPage} agent={agent} onSignOut={signOut} />}
      statusBar={
        <Ticker>{(tick) => (
          <AvailabilityBar status={status} onChange={actions.setStatus} pending={pendingActions.has('availability')} phase={phase} wrapUpSecondsLeft={wrapLeftAt(tick)} stats={statsAt(tick)} />
        )}</Ticker>
      }
      banner={
        inCall &&
        page !== 'Halaman Utama' &&
        call && (
          <Ticker>{(tick) => (
            <CallBanner
              message={
                phase === 'active'
                  ? `Panggilan aktif dengan ${call.caller.name} · ${formatClock(callSecondsAt(tick))}`
                  : `Wrap-up ${call.caller.name} · sisa ${formatClock(wrapLeftAt(tick))}`
              }
              onReturn={() => setPage('Halaman Utama')}
            />
          )}</Ticker>
        )
      }
      overlays={
        <>
          <Ticker>{(tick) => (
            <IncomingCallModal
              caller={phase === 'ringing' && call ? call.caller : null}
              secondsLeft={Math.max(0, RING_SECONDS - ringElapsedAt(tick))}
              waitSeconds={(call?.caller.queueWaitSeconds ?? 0) + ringElapsedAt(tick)}
              pendingAction={pendingActions.get('call-action')}
              onAnswer={() => {
                actions.answer()
                setPage('Halaman Utama')
              }}
              onReject={actions.reject}
            />
          )}</Ticker>
          <ToastOutlet />
          {error && <div role="alert" className="fixed bottom-6 right-6 z-100 rounded-xl bg-white p-4 shadow-xl">{error} <button type="button" onClick={clearError} aria-label="Tutup pesan">×</button></div>}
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
