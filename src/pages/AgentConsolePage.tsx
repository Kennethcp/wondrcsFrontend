import { useState } from 'react'
import { Toast } from '../components/molecules'
import { IncomingCallModal } from '../components/organisms/call'
import { AvailabilityBar, CallBanner, Header, type NavItem } from '../components/organisms/console'
import { ConsoleTemplate } from '../components/templates'
import { AGENT, SAMPLE_HISTORY, SAMPLE_TICKETS, TODAY_BASELINE } from '../data/sample'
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

const secondsSince = (from: number, now: number) => Math.max(0, Math.floor((now - from) / 1000))

/** Signed-in Agent Console: owns the console state and picks the page to show. */
export function AgentConsolePage() {
  const { state, actions } = useAgentConsole()
  const [page, setPage] = useState<NavItem>('Halaman Utama')
  const [notice, setNotice] = useState<string | null>(null)
  const now = useNow()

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

  // Session additions on top of the baseline figures from the design.
  const sessionCompleted = state.history.filter((h) => !SAMPLE_HISTORY.includes(h) && h.outcome === 'COMPLETED').length
  const sessionTickets = state.tickets.length - SAMPLE_TICKETS.length
  const summary = {
    ...TODAY_BASELINE,
    completed: TODAY_BASELINE.completed + sessionCompleted,
    ticketsCreated: TODAY_BASELINE.ticketsCreated + sessionTickets,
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
    content = <TicketsPage tickets={state.tickets} actions={actions} notify={notify} />
  } else if (call && phase === 'active') {
    content = <ActiveCallPage call={call} durationSeconds={callSeconds} tickets={state.tickets} actions={actions} notify={notify} />
  } else if (call && phase === 'wrapUp') {
    content = <WrapUpPage key={call.uuid} call={call} secondsLeft={wrapLeft} actions={actions} notify={notify} />
  } else {
    content = (
      <HomePage
        greeting={`${greetingFor(new Date(now))}, ${AGENT.name.split(' ')[0]}`}
        status={status}
        statusSeconds={statusSeconds}
        statusSince={timeOfDay(state.statusSince)}
        summary={summary}
        recentCalls={state.history.filter((h) => isSameDay(h.at, now)).slice(0, 6)}
        tickets={state.tickets.filter((t) => t.status !== 'COMPLETED' && t.status !== 'CANCELLED')}
        onTestAudio={() => notify('Tes audio: headset & mikrofon berfungsi')}
        onToggleBreak={() => actions.setStatus(status === 'available' ? 'away' : 'available')}
        onOpenHistory={() => setPage('Riwayat')}
        onOpenTickets={() => setPage('Ticket')}
      />
    )
  }

  return (
    <ConsoleTemplate
      header={<Header active={page} onNavigate={setPage} agent={AGENT} hasNotifications />}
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
        </>
      }
    >
      {content}
    </ConsoleTemplate>
  )
}
