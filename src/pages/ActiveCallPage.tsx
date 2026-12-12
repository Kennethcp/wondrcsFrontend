import { useState } from 'react'
import {
  ActiveCallCard,
  BlockCardModal,
  BlockResultModal,
  CallTimelineCard,
  ConsentCard,
  Customer360Card,
  DebitCardsCard,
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
import type { CallSession, DebitCard, Ticket } from '../types'

// Designs: "Agent – Panggilan Aktif (Nasabah Login)", "Agent – Verifikasi Tamu (GUEST)",
// "Agent – Blokir Kartu Instan".

type ActiveCallPageProps = {
  call: CallSession
  durationSeconds: number
  tickets: Ticket[]
  actions: ConsoleActions
  notify: (message: string) => void
}

export function ActiveCallPage({ call, durationSeconds, tickets, actions, notify }: ActiveCallPageProps) {
  const [blockTarget, setBlockTarget] = useState<DebitCard | null>(null)
  const [showBlockResult, setShowBlockResult] = useState(false)
  const [ticketDefaults, setTicketDefaults] = useState<MiniTicketDefaults | null>(null)

  const guest = call.caller.mode === 'GUEST'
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
              <DebitCardsCard
                call={call}
                onBlock={setBlockTarget}
                onReportFraud={() => {
                  actions.reportFraud()
                  notify('FRAUD_REPORTED dicatat · Supervisor diberi tahu')
                }}
              />
            </>
          )
        }
        right={
          <>
            {guest ? <GuestScopeCard call={call} /> : <OpenTicketsCard tickets={openTickets} />}
            <NotesCard
              call={call}
              onChange={actions.setNotes}
              onSave={() => {
                actions.saveNotes()
                notify('Catatan disimpan')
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
        onConfirm={(reason, note) => {
          if (blockTarget) actions.block(blockTarget.id, reason, note)
          setBlockTarget(null)
          setShowBlockResult(true)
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
        onCancel={() => setTicketDefaults(null)}
        onSubmit={(ticket) => {
          actions.createTicket(ticket)
          setTicketDefaults(null)
          notify('Mini-Ticket dibuat · status CREATED')
        }}
      />
    </>
  )
}
