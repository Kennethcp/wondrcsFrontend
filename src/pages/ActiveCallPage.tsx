import { useRef, useState } from 'react'
import { Button, Card, Heading } from '../components/atoms'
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
  type GuestGoal,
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
  const category = call.caller.category
  const failedTransaction = category === 'FAILED_TRANSACTION'
  const [identityRequested, setIdentityRequested] = useState(false)
  const [blockTarget, setBlockTarget] = useState<DebitCard | null>(null)
  const [showBlockResult, setShowBlockResult] = useState(false)
  const [reportingFraud, setReportingFraud] = useState(false)
  /** What a guest asked for, waiting for the transaction check. Open at once when that is why they called. */
  const [requestedGoal, setGuestGoal] = useState<GuestGoal | null>(
    category === 'BLOCK_CARD' ? 'block' : category === 'FRAUD_REPORT' ? 'fraud' : failedTransaction ? 'transfer' : null,
  )
  const cardsRef = useRef<HTMLDivElement>(null)
  const [ticketDefaults, setTicketDefaults] = useState<MiniTicketDefaults | null>(null)

  const guest = call.caller.mode === 'GUEST'
  const protectiveCall = category === 'BLOCK_CARD' || category === 'FRAUD_REPORT'
  const identityNeeded = identityRequested || protectiveCall || failedTransaction || call.attempts.length > 0
  const guestGoal = call.transactionCheckPassed ? null : requestedGoal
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

  const recordFailedTransaction = () => openTicketDrawer({ category: 'TRANSACTION_DISPUTE', subject: '' })

  /** The guest's cards are on the page once the check passed: go to them, or start with the only one that can be blocked. */
  const blockGuestCard = () => {
    if (!call.transactionCheckPassed) return setGuestGoal('block')
    const active = call.cards.filter((card) => card.status === 'ACTIVE')
    if (active.length === 1) setBlockTarget(active[0])
    else cardsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const cardsCard = (
    <DebitCardsCard
      call={call}
      onBlock={setBlockTarget}
      onReportFraud={() => setReportingFraud(true)}
      onRetry={actions.reloadCards}
      disabled={Boolean(pendingCallAction)}
    />
  )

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
              {identityNeeded ? (
                <GuestVerificationCard call={call} onVerify={actions.verify} pending={pendingCallAction === 'verify'} disabled={Boolean(pendingCallAction)} />
              ) : (
                <Card className="gap-3 pt-5" labelledBy="guest-guidance-title">
                  <Heading id="guest-guidance-title">
                    {category === 'LOGIN_ISSUE' ? 'Kendala login wondr' : 'Bantuan umum'}
                  </Heading>
                  <p className="text-sm text-ink-soft">
                    {category === 'LOGIN_ISSUE'
                      ? 'Berikan panduan login umum. Untuk pemulihan akses, arahkan ke kanal resmi wondr dan jangan meminta kata sandi, PIN, atau OTP.'
                      : 'Jawab pertanyaan tentang informasi publik. Verifikasi identitas sebelum membuka atau menyampaikan informasi khusus nasabah.'}
                  </p>
                  <Button variant="outline" onClick={() => setIdentityRequested(true)} disabled={Boolean(pendingCallAction)}>
                    Mulai verifikasi identitas
                  </Button>
                </Card>
              )}
              {(protectiveCall || failedTransaction) && <AdditionalVerificationLocked />}
            </>
          ) : guest ? (
            <>
              <GuestVerifiedCard call={call} />
              {failedTransaction && !guestGoal && !call.transactionCheckPassed && (
                <Button variant="outline" onClick={() => setGuestGoal('transfer')} disabled={Boolean(pendingCallAction)}>
                  Lanjutkan verifikasi transaksi
                </Button>
              )}
              {guestGoal ? (
                <AdditionalVerificationCard
                  call={call}
                  goal={guestGoal}
                  onCancel={() => setGuestGoal(null)}
                  onCheck={actions.checkTransactions}
                  onDecide={async (confirmed) => {
                    const decision = await actions.decideTransactions(confirmed)
                    if (decision?.transactionCheckPassed) {
                      notify(guestGoal === 'transfer'
                        ? 'Transaksi cocok. Lengkapi tiket untuk transaksi yang gagal.'
                        : 'Transaksi cocok. Blokir kartu dan laporan fraud sudah terbuka.')
                      if (guestGoal === 'fraud') setReportingFraud(true)
                      if (guestGoal === 'transfer') recordFailedTransaction()
                    }
                    return decision
                  }}
                  pendingAction={pendingCallAction}
                  disabled={Boolean(pendingCallAction)}
                />
              ) : (
                <>
                  {call.transactionCheckPassed && <div ref={cardsRef}>{cardsCard}</div>}
                  <Customer360Card call={call} loading={detailsLoading} />
                </>
              )}
            </>
          ) : (
            <>
              <Customer360Card call={call} loading={detailsLoading} />
              {cardsCard}
            </>
          )
        }
        right={
          <>
            {guest && protectiveCall && !call.verified && (
              <Card className="gap-3 pt-5" labelledBy="protective-intake-title">
                <Heading id="protective-intake-title">
                  {category === 'FRAUD_REPORT' ? 'Laporan awal penipuan' : 'Permintaan blokir kartu'}
                </Heading>
                <p className="text-sm text-ink-soft">
                  {category === 'FRAUD_REPORT'
                    ? 'Catat kronologi awal dan teruskan ke tim fraud melalui jalur resmi meski identitas belum terverifikasi. Verifikasi sebelum menyampaikan detail rekening.'
                    : 'Prioritaskan kartu hilang atau dicuri. Jika verifikasi tidak dapat diselesaikan, eskalasikan segera melalui prosedur resmi penanganan kartu hilang.'}
                </p>
                <a href="#notes-title" className="text-sm font-semibold text-teal underline">
                  Buka Catatan agent
                </a>
              </Card>
            )}
            {guest ? (
              <GuestScopeCard
                call={call}
                goal={guestGoal}
                onBlockCard={blockGuestCard}
                onReportFraud={() => call.transactionCheckPassed ? setReportingFraud(true) : setGuestGoal('fraud')}
                onFailedTransaction={() => call.transactionCheckPassed ? recordFailedTransaction() : setGuestGoal('transfer')}
                failedTransactionRecorded={tickets.some((t) => call.ticketIds.includes(t.id) && t.category === 'TRANSACTION_DISPUTE')}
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
