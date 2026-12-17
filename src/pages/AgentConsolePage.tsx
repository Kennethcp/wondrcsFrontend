import { useState } from 'react'
import { agentRoutes, useWorkspacePage } from '../lib/workspaceRoutes'
import { listMyCallsSince, listTicketedCalls } from '../api/endpoints'
import { usePrefetchedResource } from '../hooks/useResource'
import { reportSince } from '../lib/agentPerformance'
import { MyPerformancePage } from './MyPerformancePage'
import { ResourceNotice, Toast } from '../components/molecules'
import { IncomingCallModal } from '../components/organisms/call'
import { AvailabilityBar, CallBanner, Header, type NavItem } from '../components/organisms/console'
import { ConsoleTemplate } from '../components/templates'
import type { Session } from '../lib/staffApi'
import { RING_SECONDS, WRAP_UP_SECONDS, useAgentConsole } from '../hooks/useAgentConsole'
import { useNow } from '../hooks/useNow'
import { formatClock, isSameDay, timeOfDay } from '../lib/time'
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

/** Safety cap for "Performa Saya": 100 pages = the 10,000 most recent calls of all agents. */
const PERFORMANCE_MAX_PAGES = 100

const secondsSince =(from: number, now: number) => Math.max(0, Math.floor((now - from) / 1000))

/** Signed-in Agent Console: owns the console state and picks the page to show. */
export function AgentConsolePage({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const { state, actions, error, clearError, audioReady } = useAgentConsole(session)
  const agent = {
    name: session.staff.fullName, id: session.staff.agent?.employeeCode ?? '',
    initials: session.staff.fullName.split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase(),
  }
  const [page, setPage] = useWorkspacePage<NavItem>(agentRoutes, 'Halaman Utama')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()
  // Loaded in the background soon after sign-in: it reads up to 4 months of calls.
  const performance = usePrefetchedResource(`agent-performance-${session.staff.id}`, page === 'Performa', async (signal) => {
    const loadedAt = Date.now()
    const [history, tickets] = await Promise.all([
      // GET /api/calls lists every agent's calls, so this agent's 4 months can sit far down the
      // list (a burst of ~2,000 calls filled 20 pages in 1.5 days). Read until reportSince instead.
      listMyCallsSince(session.staff.id, reportSince(loadedAt), signal, PERFORMANCE_MAX_PAGES),
      listTicketedCalls(signal),
    ])
    const calls = history.calls.filter((call) => call.status === 'ENDED' && call.answeredAt !== null).map((call) => ({
      at: Date.parse(call.answeredAt ?? call.queuedAt),
      category: call.callReason,
      durationSeconds: call.durationSec ?? 0,
      needsTicket: tickets.uuids.has(call.uuid),
    }))
    return { calls, loadedAt, partial: !history.complete || !tickets.complete }
  })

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
  const callSeconds = call?.answeredAt ? secondsSince(call.answeredAt, call.endedAt ?? now) : 0
  const wrapLeft = call?.endedAt ? Math.max(0, WRAP_UP_SECONDS - secondsSince(call.endedAt, now)) : WRAP_UP_SECONDS

  const todayCalls = state.history.filter((item) => item.outcome === 'COMPLETED' && isSameDay(item.at, now))
  const summary = {
    completed: todayCalls.length,
    aht: todayCalls.length ? formatClock(Math.round(todayCalls.reduce((sum, item) => sum + item.durationSeconds, 0) / todayCalls.length)) : '—',
    ticketsCreated: state.tickets.filter((ticket) => isSameDay(ticket.createdAt, now)).length,
  }

  const stats = [
    { label: 'Routing', value: 'Longest-idle' },
    {
      label: status === 'available' ? 'Idle' : status === 'away' ? 'Away' : 'Offline',
      value: call ? '00:00' : formatClock(statusSeconds),
    },
    { label: 'Panggilan hari ini', value: String(summary.completed) },
    { label: 'AHT', value: summary.aht },
  ]

  let content
  if (page === 'Riwayat') {
    content = <HistoryPage history={state.history} now={now} />
  } else if (page === 'Ticket') {
    content = <TicketsPage staffId={session.staff.id} tickets={state.tickets} actions={actions} notify={notify} />
  } else if (page === 'Performa') {
    content = <MyPerformancePage agent={agent} calls={performance.data?.calls} loadedAt={performance.data?.loadedAt ?? now}
      partial={performance.data?.partial} notice={<ResourceNotice resource={performance} what="data performa" />} notify={notify} />
  } else if (call && phase === 'active') {
    content = <ActiveCallPage key={call.uuid} audioReady={audioReady} call={call} durationSeconds={callSeconds} tickets={state.tickets} actions={actions} notify={notify} />
  } else if (call && phase === 'wrapUp') {
    content = <WrapUpPage key={call.uuid} call={call} secondsLeft={wrapLeft} actions={actions} notify={notify} />
  } else {
    content = (
      <HomePage
        greeting={`${greetingFor(new Date(now))}, ${agent.name.split(' ')[0]}`}
        status={status}
        statusSeconds={statusSeconds}
        statusSince={timeOfDay(state.statusSince)}
        summary={summary}
        recentCalls={state.history.filter((h) => isSameDay(h.at, now)).slice(0, 6)}
        tickets={state.tickets.filter((t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED')}
        onTestAudio={() => void navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => { stream.getTracks().forEach((track) => track.stop()); notify('Mikrofon dapat diakses.') }, () => notify('Mikrofon tidak dapat diakses.'))}
        onToggleBreak={() => actions.setStatus(status === 'available' ? 'away' : 'available')}
        onOpenHistory={() => setPage('Riwayat')}
        onOpenTickets={() => setPage('Ticket')}
      />
    )
  }

  return (
    <ConsoleTemplate
      header={<Header active={page} onNavigate={setPage} agent={agent} onSignOut={onLogout} />}
      statusBar={
        <AvailabilityBar status={status} onChange={actions.setStatus} phase={phase} wrapUpSecondsLeft={wrapLeft} stats={stats} />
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
            onAnswer={() => {
              actions.answer()
              setPage('Halaman Utama')
            }}
            onReject={actions.reject}
          />
          <Toast message={notice} />
          {error && <div role="alert" className="fixed bottom-6 right-6 z-100 rounded-xl bg-white p-4 shadow-xl">{error} <button type="button" onClick={clearError} aria-label="Tutup pesan">×</button></div>}
        </>
      }
    >
      {content}
    </ConsoleTemplate>
  )
}
