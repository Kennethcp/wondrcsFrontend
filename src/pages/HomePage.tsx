import {
  FollowUpTicketsCard,
  QueueCard,
  ReadinessCard,
  ReadyHeroCard,
  RecentCallsCard,
  TodaySummaryCard,
  type TodaySummary,
} from '../components/organisms/home'
import { HomeTemplate } from '../components/templates'
import { ANNOUNCEMENTS, DEVICE_CHECKS, QUEUES, SHIFT } from '../data/sample'
import type { AgentStatus, CallRecord, Ticket } from '../types'

// Design: "Agent – Beranda (Setelah Login)".

type HomePageProps = {
  greeting: string
  status: AgentStatus
  statusSeconds: number
  statusSince: string
  summary: TodaySummary
  recentCalls: CallRecord[]
  tickets: Ticket[]
  onTestAudio: () => void
  onToggleBreak: () => void
  onOpenHistory: () => void
  onOpenTickets: () => void
}

export function HomePage({
  greeting,
  status,
  statusSeconds,
  statusSince,
  summary,
  recentCalls,
  tickets,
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
      queues={QUEUES.map((queue) => (
        <QueueCard key={queue.title} queue={queue} />
      ))}
      today={<TodaySummaryCard summary={summary} shift={SHIFT} />}
      history={<RecentCallsCard calls={recentCalls} onOpenHistory={onOpenHistory} />}
      tickets={<FollowUpTicketsCard tickets={tickets} onOpenTickets={onOpenTickets} />}
      readiness={<ReadinessCard checks={DEVICE_CHECKS} announcements={ANNOUNCEMENTS} />}
    />
  )
}
