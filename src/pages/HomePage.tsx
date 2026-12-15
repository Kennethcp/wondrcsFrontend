import {
  FollowUpTicketsCard,
  ReadinessCard,
  ReadyHeroCard,
  RecentCallsCard,
  TodaySummaryCard,
  type TodaySummary,
} from '../components/organisms/home'
import { HomeTemplate } from '../components/templates'
import type { ReadinessCheck } from '../hooks/useReadiness'
import type { AgentStatus, CallRecord, Ticket } from '../types'

// Design: "Agent – Beranda (Setelah Login)".

type HomePageProps = {
  greeting: string
  /** Date the "Hari ini" figures are for. */
  today: string
  status: AgentStatus
  statusSeconds: number
  statusSince: string
  summary: TodaySummary
  recentCalls: CallRecord[]
  tickets: Ticket[]
  readiness: ReadinessCheck[]
  onTestAudio: () => void
  onToggleBreak: () => void
  onOpenHistory: () => void
  onOpenTickets: () => void
}

export function HomePage({
  greeting,
  today,
  status,
  statusSeconds,
  statusSince,
  summary,
  recentCalls,
  tickets,
  readiness,
  onTestAudio,
  onToggleBreak,
  onOpenHistory,
  onOpenTickets,
}: HomePageProps) {
  return (
    <HomeTemplate
      hero={
        <ReadyHeroCard
          greeting={greeting}
          status={status}
          statusSeconds={statusSeconds}
          statusSince={statusSince}
          onTestAudio={onTestAudio}
          onToggleBreak={onToggleBreak}
        />
      }
      // Queue cards are hidden: agents have no queue endpoint (the snapshot is supervisor-only).
      today={<TodaySummaryCard summary={summary} caption={today} />}
      history={<RecentCallsCard calls={recentCalls} onOpenHistory={onOpenHistory} />}
      tickets={<FollowUpTicketsCard tickets={tickets} onOpenTickets={onOpenTickets} />}
      readiness={<ReadinessCard checks={readiness} />}
    />
  )
}
