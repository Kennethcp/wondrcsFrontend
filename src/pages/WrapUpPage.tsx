import type { MiniTicketDefaults } from '../components/organisms/call'
import { CallSummaryCard, ClosingChecklistCard, FinalNotesCard, MiniTicketPanel, WrapUpTimerCard } from '../components/organisms/wrapup'
import { WrapUpTemplate } from '../components/templates'
import { WRAP_UP_SECONDS, type ConsoleActions } from '../hooks/useAgentConsole'
import { TICKET_CATEGORY_FOR } from '../lib/tickets'
import type { CallSession } from '../types'

// Design: "Agent – Wrap-Up & Mini-Ticket".

type WrapUpPageProps = {
  call: CallSession
  secondsLeft: number
  actions: ConsoleActions
  notify: (message: string) => void
}

export function WrapUpPage({ call, secondsLeft, actions, notify }: WrapUpPageProps) {
  const defaults: MiniTicketDefaults = call.lastBlock
    ? { category: 'CARD_REPLACEMENT', subject: `Kartu pengganti ${call.lastBlock.cardName}` }
    : { category: TICKET_CATEGORY_FOR[call.caller.category], subject: '' }

  return (
    <WrapUpTemplate
      summary={<CallSummaryCard call={call} />}
      progress={
        <>
          <WrapUpTimerCard secondsLeft={secondsLeft} total={WRAP_UP_SECONDS} />
          <ClosingChecklistCard call={call} onFinish={actions.finishWrapUp} />
        </>
      }
      notes={<FinalNotesCard call={call} onChange={actions.setNotes} />}
      aside={
        <MiniTicketPanel
          call={call}
          defaults={defaults}
          onCreate={async (ticket) => {
            const id = await actions.createTicket(ticket)
            if (id) notify(`Mini-Ticket ${id} dibuat · status CREATED`)
            return id
          }}
        />
      }
    />
  )
}
