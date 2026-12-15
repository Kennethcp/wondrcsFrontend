import { useState } from 'react'
import {
  ActiveCallCard,
  BlockCardModal,
  BlockResultModal,
  CallTimelineCard,
  ConsentCard,
  Customer360Card,
  DebitCardsCard,
  FraudReportModal,
  GuestScopeCard,
  GuestVerificationCard,
  MiniTicketDrawer,
  NotesCard,
  OpenTicketsCard,
  type MiniTicketDefaults,
} from '../components/organisms/call'
import { CallTemplate } from '../components/templates'
import type { ConsoleActions } from '../hooks/useAgentConsole'
import { TICKET_CATEGORY_FOR } from '../lib/tickets'
import type { CallSession, DebitCard } from '../types'

// Designs: "Agent – Panggilan Aktif (Nasabah Login)", "Agent – Verifikasi Tamu (GUEST)",
// "Agent – Blokir Kartu Instan".

type ActiveCallPageProps = {
  call: CallSession
  durationSeconds: number
  actions: ConsoleActions
  notify: (message: string) => void
}

export function ActiveCallPage({ call, durationSeconds, actions, notify }: ActiveCallPageProps) {
  const [blockTarget, setBlockTarget] = useState<DebitCard | null>(null)
  const [showBlockResult, setShowBlockResult] = useState(false)
  const [reportingFraud, setReportingFraud] = useState(false)
  const [ticketDefaults, setTicketDefaults] = useState<MiniTicketDefaults | null>(null)

  const guest = call.caller.mode === 'GUEST'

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
              onEnd={actions.end}
            />
            <ConsentCard call={call} />
            <CallTimelineCard call={call} />
          </>
        }
        middle={
          guest && !call.verified ? (
            <GuestVerificationCard call={call} onVerify={actions.verify} />
          ) : (
            <>
              <Customer360Card call={call} />
              <DebitCardsCard call={call} onBlock={setBlockTarget} onReportFraud={() => setReportingFraud(true)} />
            </>
          )
        }
        right={
          <>
            {guest ? <GuestScopeCard call={call} /> : <OpenTicketsCard tickets={call.openTickets} />}
            <NotesCard
              call={call}
              onChange={actions.setNotes}
              onSave={async () => {
                if (await actions.saveNotes()) notify('Catatan disimpan')
              }}
              onCreateTicket={() => openTicketDrawer()}
              canCreateTicket={call.verified}
              className="flex-1"
            />
          </>
        }
      />

      <BlockCardModal
        card={blockTarget}
        ownerName={call.caller.name}
        onCancel={() => setBlockTarget(null)}
        onConfirm={async (reason, note) => {
          if (!blockTarget) return
          const ok = await actions.block(blockTarget.id, reason, note)
          setBlockTarget(null)
          if (ok) setShowBlockResult(true)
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

      <FraudReportModal
        open={reportingFraud}
        onCancel={() => setReportingFraud(false)}
        onSubmit={async (summary) => {
          const ok = await actions.reportFraud(summary)
          if (ok) {
            setReportingFraud(false)
            notify('FRAUD_REPORTED dicatat · Supervisor diberi tahu')
          }
          return ok
        }}
      />

      <MiniTicketDrawer
        key={ticketDefaults ? `${ticketDefaults.category}-${ticketDefaults.subject}` : 'closed'}
        open={ticketDefaults !== null}
        callUuid={call.uuid}
        defaults={ticketDefaults ?? { category: 'GENERAL', subject: '' }}
        onCancel={() => setTicketDefaults(null)}
        onSubmit={async (ticket) => {
          const id = await actions.createTicket(ticket)
          if (id) {
            setTicketDefaults(null)
            notify(`Mini-Ticket ${id} dibuat · status CREATED`)
          }
        }}
      />
    </>
  )
}
