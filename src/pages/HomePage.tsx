import { useState, type ReactNode } from 'react'
import {
  AudioReadinessCard,
  FollowUpTicketsCard,
  ReadyHeroCard,
  RecentCallsCard,
  TodaySummaryCard,
  type TodaySummary,
} from '../components/organisms/home'
import { CallHistoryDetail } from '../components/organisms/history'
import { HomeTemplate } from '../components/templates'
import type { AgentStatus, CallRecord, Ticket } from '../types'

// Design: "Agent – Beranda (Setelah Login)".

type HomePageProps = {
  agentId: number
  greeting: string
  status: AgentStatus
  statusSeconds: number
  statusSince: string
  summary: TodaySummary
  recentCalls: CallRecord[]
  tickets: Ticket[]
  ticketsLoading?: boolean
  ticketsError?: boolean
  historyLoading?: boolean
  historyError?: boolean
  ticketNotice?: ReactNode
  statusPending?: boolean
  testingAudio?: boolean
  onTestAudio: () => void
  onToggleBreak: () => void
  onOpenHistory: () => void
  onOpenTickets: () => void
}

export function HomePage({
  agentId,
  greeting,
  status,
  statusSeconds,
  statusSince,
  summary,
  recentCalls,
  tickets,
  ticketsLoading = false,
  ticketsError = false,
  historyLoading = false,
  historyError = false,
  ticketNotice,
  statusPending = false,
  testingAudio = false,
  onTestAudio,
  onToggleBreak,
  onOpenHistory,
  onOpenTickets,
}: HomePageProps) {
  // Closes by itself when a call is answered, because the active call page replaces this one.
  const [openCallId, setOpenCallId] = useState<string | null>(null)
  return (
    <>
      <HomeTemplate
        hero={
          <ReadyHeroCard
            greeting={greeting}
            status={status}
            statusSeconds={statusSeconds}
            statusSince={statusSince}
            statusPending={statusPending}
            testingAudio={testingAudio}
            onTestAudio={onTestAudio}
            onToggleBreak={onToggleBreak}
          />
        }
        queues={null}
        today={<TodaySummaryCard summary={summary} shift="—" historyLoading={historyLoading} historyError={historyError} />}
        history={<RecentCallsCard calls={recentCalls} loading={historyLoading} unavailable={historyError} onOpenCall={setOpenCallId} onOpenHistory={onOpenHistory} />}
        tickets={<FollowUpTicketsCard tickets={tickets} loading={ticketsLoading} unavailable={ticketsError} notice={ticketNotice} onOpenTickets={onOpenTickets} />}
        readiness={<AudioReadinessCard />}
      />
      {openCallId && (
        <CallHistoryDetail
          key={openCallId}
          callId={openCallId}
          call={recentCalls.find((call) => call.id === openCallId)}
          agentId={agentId}
          onClose={() => setOpenCallId(null)}
        />
      )}
    </>
  )
}
