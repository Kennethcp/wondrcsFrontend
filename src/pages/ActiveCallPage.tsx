import { useState } from 'react'
import {
  ActiveCallPopup,
  AdditionalVerificationCard,
  AdditionalVerificationLocked,
  BlockCardModal,
  BlockResultModal,
  CallerLocationCard,
  CallTimelineCard,
  ConsentCard,
  Customer360Card,
  DebitCardsCard,
  GuestScopeCard,
  GuestVerificationCard,
  GuestVerifiedCard,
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

// Designs, page "Panggilan Aktif": "Agent – Panggilan Aktif (Nasabah Login)", "Tamu · 1 Verifikasi identitas",
// "Tamu · 2 Blokir kartu → Verifikasi tambahan", "Popup/Panggilan aktif". Also "Agent – Blokir Kartu Instan".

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
  /** A guest asked to block a card: they first prove it is theirs. Open at once when that is why they called. */
  const [guestBlocking, setGuestBlocking] = useState(call.caller.category === 'BLOCK_CARD')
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
            <ConsentCard call={call} />
            <CallerLocationCard callUuid={call.uuid} />
            <CallTimelineCard call={call} loading={detailsLoading} />
          </>
        }
        middle={
          guest && !call.verified ? (
            <>
              <GuestVerificationCard call={call} onVerify={actions.verify} pending={pendingCallAction === 'verify'} disabled={Boolean(pendingCallAction)} />
              <AdditionalVerificationLocked />
            </>
          ) : guest ? (
            <>
              <GuestVerifiedCard call={call} />
              {guestBlocking ? (
                <AdditionalVerificationCard
                  call={call}
                  onCancel={() => setGuestBlocking(false)}
                  onBlock={setBlockTarget}
                  onRetry={actions.reloadCards}
                  disabled={Boolean(pendingCallAction)}
                />
              ) : (
                <Customer360Card call={call} loading={detailsLoading} />
              )}
            </>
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
            {guest ? (
              <GuestScopeCard
                call={call}
                blocking={guestBlocking}
                onBlockCard={() => setGuestBlocking(true)}
                onReportFraud={() => setReportingFraud(true)}
                onCreateTicket={() => openTicketDrawer()}
                disabled={Boolean(pendingCallAction)}
              />
            ) : <OpenTicketsCard tickets={openTickets} loading={detailsLoading} />}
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

      <ActiveCallPopup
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

      <BlockCardModal
        card={blockTarget}
        ownerName={call.caller.name}
        pending={pendingCallAction === 'block'}
        onCancel={() => setBlockTarget(null)}
        onConfirm={async (reason) => {
          if (!blockTarget || !await actions.block(blockTarget.id, reason)) return
          setBlockTarget(null)
          setGuestBlocking(false)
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
