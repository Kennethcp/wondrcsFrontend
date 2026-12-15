import { useState } from 'react'
import { listMyCalls, listMyCallsSince, listTicketedCalls, listTickets } from '../api/endpoints'
import { errorMessage } from '../api/http'
import { isHistoryCall, toCallRecord, toHandledCall, toTicket } from '../api/mappers'
import type { ApiStaff } from '../api/types'
import { DataNotice, Toast } from '../components/molecules'
import { IncomingCallModal } from '../components/organisms/call'
import { AvailabilityBar, CallBanner, Header, type NavItem } from '../components/organisms/console'
import { ConsoleTemplate } from '../components/templates'
import { RING_SECONDS, WRAP_UP_SECONDS, useAgentConsole } from '../hooks/useAgentConsole'
import { useNow } from '../hooks/useNow'
import { useReadiness } from '../hooks/useReadiness'
import { useResource } from '../hooks/useResource'
import { reportSince } from '../lib/myPerformance'
import { initialsOf } from '../lib/people'
import { formatClock, isSameDay, longDate, timeOfDay } from '../lib/time'
import { ActiveCallPage } from './ActiveCallPage'
import { HistoryPage } from './HistoryPage'
import { HomePage } from './HomePage'
import { MyPerformancePage } from './MyPerformancePage'
import { TicketsPage } from './TicketsPage'
import { WrapUpPage } from './WrapUpPage'

function greetingFor(date: Date) {
  const hour = date.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const secondsSince = (from: number, now: number) => Math.max(0, Math.floor((now - from) / 1000))

const HISTORY_DAYS = 7
/** Pages of 100 calls read for "Performa Saya" (about four months of history). */
const PERFORMANCE_MAX_PAGES = 30

/**
 * Signed-in Agent Console, fully on the backend: REST for history, tickets and
 * every call action; Socket.IO for rings and call events; mediasoup for audio.
 */
export function AgentConsolePage({ staff, onSignOut }: { staff: ApiStaff; onSignOut: () => void }) {
  const agent = { name: staff.fullName, id: staff.agent?.employeeCode ?? `#${staff.id}`, initials: initialsOf(staff.fullName) }
  const [page, setPage] = useState<NavItem>('Halaman Utama')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

  const notify = (message: string) => {
    setNotice(message)
    setTimeout(() => setNotice((current) => (current === message ? null : current)), 3500)
  }
  const { state, actions } = useAgentConsole(staff, {
    notify,
    // A call ended or a ticket was created: history and ticket lists are stale.
    onDataChanged: () => {
      calls.reload()
      tickets.reload()
    },
  })
  const readiness = useReadiness(state.connected)

  const { call, status } = state
  const phase = call?.phase
  const inCall = phase === 'active' || phase === 'wrapUp'

  const statusSeconds = secondsSince(state.statusSince, now)
  const ringElapsed = call ? secondsSince(call.ringAt, now) : 0
  const ringLeft = Math.max(0, RING_SECONDS - ringElapsed)
  const callSeconds = call?.answeredAt ? secondsSince(call.answeredAt, call.endedAt ?? now) : 0
  const wrapLeft = call?.endedAt ? Math.max(0, WRAP_UP_SECONDS - secondsSince(call.endedAt, now)) : WRAP_UP_SECONDS

  // The agent's calls of the last days and their tickets (created by or assigned to them).
  const calls = useResource(`calls:${staff.id}`, async (signal) => {
    const since = new Date().setHours(0, 0, 0, 0) - (HISTORY_DAYS - 1) * 86_400_000
    return (await listMyCalls(staff.id, since, signal)).filter(isHistoryCall).map(toCallRecord)
  })
  const tickets = useResource(`tickets:${staff.id}`, async (signal) => {
    const page = await listTickets({}, signal)
    return page.items.filter((t) => t.createdBy === staff.id || t.assignedTo?.id === staff.id)
  })
  // Loaded when "Performa" opens; calls handled since the oldest month on its trend chart.
  const performance = useResource(page === 'Performa' ? `performance:${staff.id}` : null, async (signal) => {
    const loadedAt = Date.now()
    const [mine, ticketed] = await Promise.all([
      listMyCallsSince(staff.id, reportSince(loadedAt), signal, PERFORMANCE_MAX_PAGES),
      listTicketedCalls(signal),
    ])
    return {
      loadedAt,
      calls: mine.calls.filter((c) => c.status === 'ENDED').map((c) => toHandledCall(c, ticketed.uuids)),
      partial: !mine.complete || !ticketed.complete,
    }
  })
  const history = calls.data ?? []
  const myTickets = (tickets.data ?? []).map((t) => toTicket(t, now))

  const navigate = (next: NavItem) => {
    setPage(next)
    // Fresh figures when coming back to a list.
    if (next === 'Riwayat' || next === 'Halaman Utama') calls.reload()
    if (next === 'Ticket' || next === 'Halaman Utama') tickets.reload()
  }

  const todayCalls = history.filter((c) => isSameDay(c.at, now) && c.outcome === 'COMPLETED')
  const summary = {
    completed: todayCalls.length,
    aht: formatClock(todayCalls.length ? todayCalls.reduce((s, c) => s + c.durationSeconds, 0) / todayCalls.length : 0),
    ticketsCreated: (tickets.data ?? []).filter((t) => t.createdBy === staff.id && isSameDay(Date.parse(t.createdAt), now)).length,
  }

  const historyNotice = (
    <DataNotice loading={calls.loading} error={calls.error ? errorMessage(calls.error) : null} onRetry={calls.reload} what="riwayat panggilan" />
  )
  const ticketsNotice = (
    <DataNotice loading={tickets.loading} error={tickets.error ? errorMessage(tickets.error) : null} onRetry={tickets.reload} what="tiket" />
  )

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
    content = <HistoryPage history={history} now={now} notice={historyNotice} />
  } else if (page === 'Performa') {
    content = (
      <MyPerformancePage
        agent={agent}
        calls={performance.data?.calls}
        loadedAt={performance.data?.loadedAt ?? now}
        partial={performance.data?.partial}
        notice={
          <DataNotice
            loading={performance.loading}
            error={performance.error ? errorMessage(performance.error) : null}
            onRetry={performance.reload}
            what="data performa"
          />
        }
        notify={notify}
      />
    )
  } else if (page === 'Ticket') {
    content = <TicketsPage tickets={myTickets} notice={ticketsNotice} onChanged={tickets.reload} notify={notify} />
  } else if (call && phase === 'active') {
    content = <ActiveCallPage call={call} durationSeconds={callSeconds} actions={actions} notify={notify} />
  } else if (call && phase === 'wrapUp') {
    content = <WrapUpPage key={call.uuid} call={call} secondsLeft={wrapLeft} actions={actions} notify={notify} />
  } else {
    content = (
      <HomePage
        greeting={`${greetingFor(new Date(now))}, ${agent.name.split(' ')[0]}`}
        today={longDate(now)}
        status={status}
        statusSeconds={statusSeconds}
        statusSince={timeOfDay(state.statusSince)}
        summary={summary}
        recentCalls={history.filter((h) => isSameDay(h.at, now)).slice(0, 6)}
        tickets={myTickets.filter((t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED')}
        readiness={readiness.checks}
        onTestAudio={async () => {
          const device = await readiness.testMicrophone()
          notify(device ? `Mikrofon berfungsi · ${device}` : 'Akses mikrofon ditolak · izinkan di pengaturan browser')
        }}
        onToggleBreak={() => actions.setStatus(status === 'available' ? 'away' : 'available')}
        onOpenHistory={() => navigate('Riwayat')}
        onOpenTickets={() => navigate('Ticket')}
      />
    )
  }

  return (
    <ConsoleTemplate
      header={<Header active={page} onNavigate={navigate} agent={agent} onSignOut={onSignOut} />}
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
            onReturn={() => navigate('Halaman Utama')}
          />
        )
      }
      overlays={
        <>
          <IncomingCallModal
            caller={phase === 'ringing' && call ? call.caller : null}
            secondsLeft={ringLeft}
            waitSeconds={call ? secondsSince(call.caller.queuedAt, now) : 0}
            onAnswer={() => {
              actions.answer()
              setPage('Halaman Utama')
            }}
            onReject={actions.reject}
          />
          <Toast message={notice} />
        </>
      }
    >
      {content}
    </ConsoleTemplate>
  )
}
