import type { CallSession, DebitCard } from '../../../types'
import { Button, Card, Divider, Heading, Pill } from '../../atoms'
import { DebitCardRow } from '../../molecules'

export function DebitCardsCard({
  call,
  onBlock,
  onReportFraud,
}: {
  call: CallSession
  onBlock: (card: DebitCard) => void
  onReportFraud: () => void
}) {
  return (
    <Card className="gap-4 pt-5" labelledBy="cards-title">
      <div className="flex items-center justify-between gap-2">
        <Heading id="cards-title" size="lg">Kartu debit nasabah</Heading>
        <Pill tone="orange" size="md">
          Aksi protektif
        </Pill>
      </div>

      <ul className="flex flex-col gap-3">
        {call.cards.map((card) => (
          <DebitCardRow key={card.id} card={card} onBlock={onBlock} />
        ))}
      </ul>

      <Divider className="mt-1" />
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5 font-bold">Curiga ada penipuan?</p>
          <p className="mt-0.5 text-[13px] leading-4.5 text-ink-soft">
            {call.fraudReported
              ? 'FRAUD_REPORTED tercatat dan Supervisor sudah diberi tahu.'
              : 'Catat sebagai FRAUD_REPORTED dan beri tahu Supervisor.'}
          </p>
        </div>
        <Button variant="danger" onClick={onReportFraud} disabled={call.fraudReported} className="min-w-42.5">
          {call.fraudReported ? 'Fraud dilaporkan' : 'Laporkan fraud'}
        </Button>
      </div>
    </Card>
  )
}
