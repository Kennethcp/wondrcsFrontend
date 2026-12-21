import type { MiniTicketDefaults } from '../components/organisms/call'
import { CallSummaryCard, ClosingChecklistCard, FinalNotesCard, MiniTicketPanel, WrapUpTimerCard } from '../components/organisms/wrapup'
import { WrapUpTemplate } from '../components/templates'
import { WRAP_UP_SECONDS, type ConsoleActions } from '../hooks/useAgentConsole'
import { TICKET_CATEGORY_FOR } from '../utilities/tickets'
import type { CallSession } from '../types'
import { notify } from '../stores/toastStore'

// Design: "Agent – Wrap-Up & Mini-Ticket".

type WrapUpPageProps = {
  call: CallSession
  secondsLeft: number
  actions: ConsoleActions
  pendingActions?: ReadonlyMap<string, string>
}

export function WrapUpPage({ call, secondsLeft, actions, pendingActions = new Map() }: WrapUpPageProps) {
  const pendingCallAction = pendingActions.get('call-action')
  const finishing = pendingActions.get('availability') === 'finishWrapUp'
  const defaults: MiniTicketDefaults = call.lastBlock
    ? { category: 'CARD_REPLACEMENT', subject: `Kartu pengganti ${call.lastBlock.cardName}` }
    : { category: TICKET_CATEGORY_FOR[call.caller.category], subject: '' }

  return (
    <WrapUpTemplate
      summary={<CallSummaryCard call={call} />}
      progress={
        <>
          <WrapUpTimerCard secondsLeft={secondsLeft} total={WRAP_UP_SECONDS} />
          <ClosingChecklistCard call={call} onFinish={actions.finishWrapUp} pending={finishing} disabled={Boolean(pendingCallAction) || pendingActions.has('availability')} />
        </>
      }
      notes={<FinalNotesCard call={call} onChange={actions.setNotes} onSave={actions.saveNotes} saving={pendingCallAction === 'saveNotes'} disabled={Boolean(pendingCallAction) || finishing} loadingTimeline={pendingActions.has('details')} />}
      aside={
        <MiniTicketPanel
          call={call}
          defaults={defaults}
          pending={pendingCallAction === 'createTicket'}
          disabled={(Boolean(pendingCallAction) && pendingCallAction !== 'createTicket') || finishing}
          onCreate={async (ticket) => {
            if (!await actions.createTicket(ticket)) return false
            notify('Mini-Ticket dibuat · status CREATED')
            return true
          }}
        />
      }
    />
  )
}
