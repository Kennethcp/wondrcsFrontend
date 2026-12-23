import { useState } from 'react'
import {
  ActiveCallCard,
  BlockCardModal,
  BlockResultModal,
  CallerLocationCard,
  CallTimelineCard,
  ConsentCard,
  Customer360Card,
  DebitCardsCard,
  GuestScopeCard,
  GuestVerificationCard,
  MiniTicketDrawer,
  NotesCard,
  OpenTicketsCard,
  ReportFraudModal,
  type MiniTicketDefaults,
} from '../components/organisms/call'
import { CallTemplate } from '../components/templates'
import type { ConsoleActions } from '../hooks/useAgentConsole'
import { TICKET_CATEGORY_FOR } from '../utilities/tickets'
import type { CallSession, DebitCard, Ticket } from '../types'

// Designs: "Agent – Panggilan Aktif (Nasabah Login)", "Agent – Verifikasi Tamu (GUEST)",
// "Agent – Blokir Kartu Instan".

type ActiveCallPageProps = {
  audioReady: boolean
  call: CallSession
  durationSeconds: number
  tickets: Ticket[]
  pendingActions?: ReadonlyMap<string, string>
  actions: ConsoleActions
  notify: (message: string) => void
}

export function ActiveCallPage({ audioReady, call, durationSeconds, tickets, pendingActions = new Map(), actions, notify }: ActiveCallPageProps) {
  const [blockTarget, setBlockTarget] = useState<DebitCard | null>(null)
  const [showBlockResult, setShowBlockResult] = useState(false)
  const [reportingFraud, setReportingFraud] = useState(false)
  const [ticketDefaults, setTicketDefaults] = useState<MiniTicketDefaults | null>(null)

  const guest = call.caller.mode === 'GUEST'
  const pendingCallAction = pendingActions.get('call-action')
  const detailsLoading = pendingActions.has('details') || pendingActions.has('recover') || pendingCallAction === 'answer' || pendingCallAction === 'verify'
  const openTickets = tickets.filter(
    (t) =>
      (call.caller.openTicketIds.includes(t.id) || call.ticketIds.includes(t.id)) &&
      t.status !== 'COMPLETED' &&
      t.status !== 'CANCELLED',
  )

  const openTicketDrawer = (defaults?: MiniTicketDefaults) =>
    setTicketDefaults(defaults ?? { category: TICKET_CATEGORY_FOR[call.caller.category], subject: '' })

  return (
    <>
      <CallTemplate
        left={
          <>
            <ActiveCallCard
              call={call}
              durationSeconds={durationSeconds}
              onToggleMute={actions.toggleMute}
              onToggleHold={actions.toggleHold}
              onReconnectAudio={actions.reconnectAudio}
              audioReady={audioReady}
              pendingAction={pendingCallAction}
              holding={pendingActions.has('hold')}
              onEnd={actions.end}
            />
            <ConsentCard call={call} />
            <CallerLocationCard callUuid={call.uuid} />
            <CallTimelineCard call={call} loading={detailsLoading} />
          </>
        }
        middle={
          guest && !call.verified ? (
            <GuestVerificationCard call={call} onVerify={actions.verify} pending={pendingCallAction === 'verify'} disabled={Boolean(pendingCallAction)} />
          ) : (
            <>
              <Customer360Card call={call} loading={detailsLoading} />
              <DebitCardsCard
                call={call}
                onBlock={setBlockTarget}
                onReportFraud={() => setReportingFraud(true)}
                onRetry={actions.reloadCards}
                disabled={Boolean(pendingCallAction)}
              />
            </>
          )
        }
        right={
          <>
            {guest ? <GuestScopeCard call={call} /> : <OpenTicketsCard tickets={openTickets} loading={detailsLoading} />}
            <NotesCard
              call={call}
              onChange={actions.setNotes}
              onSave={async () => {
                if (await actions.saveNotes()) notify('Catatan disimpan')
              }}
              onCreateTicket={() => openTicketDrawer()}
              canCreateTicket={call.verified}
              saving={pendingCallAction === 'saveNotes'}
              disabled={Boolean(pendingCallAction)}
              className="flex-1"
            />
          </>
        }
      />

      <BlockCardModal
        card={blockTarget}
        ownerName={call.caller.name}
        pending={pendingCallAction === 'block'}
        onCancel={() => setBlockTarget(null)}
        onConfirm={async (reason) => {
          if (!blockTarget || !await actions.block(blockTarget.id, reason)) return
          setBlockTarget(null)
          setShowBlockResult(true)
        }}
      />

      <ReportFraudModal
        open={reportingFraud}
        caller={call.caller}
        pending={pendingCallAction === 'reportFraud'}
        onCancel={() => setReportingFraud(false)}
        onSubmit={async (summary) => {
          const saved = await actions.reportFraud(summary)
          if (saved) {
            setReportingFraud(false)
            notify('Laporan fraud terkirim ke Supervisor.')
          }
          return Boolean(saved)
        }}
      />

      <BlockResultModal
        result={showBlockResult ? (call.lastBlock ?? null) : null}
        onClose={() => setShowBlockResult(false)}
        onCreateReplacementTicket={() => {
          setShowBlockResult(false)
          openTicketDrawer({
            category: 'CARD_REPLACEMENT',
            subject: call.lastBlock ? `Kartu pengganti ${call.lastBlock.cardName}` : '',
          })
        }}
      />

      <MiniTicketDrawer
        key={ticketDefaults ? `${ticketDefaults.category}-${ticketDefaults.subject}` : 'closed'}
        open={ticketDefaults !== null}
        callUuid={call.uuid}
        defaults={ticketDefaults ?? { category: 'GENERAL', subject: '' }}
        pending={pendingCallAction === 'createTicket'}
        disabled={Boolean(pendingCallAction) && pendingCallAction !== 'createTicket'}
        onCancel={() => setTicketDefaults(null)}
        onSubmit={async (ticket) => {
          if (!await actions.createTicket(ticket)) return
          setTicketDefaults(null)
          notify('Mini-Ticket dibuat')
        }}
      />
    </>
  )
}
