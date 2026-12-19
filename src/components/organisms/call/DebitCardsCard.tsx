import type { CallSession, DebitCard } from '../../../types'
import { Button, Card, Divider, Heading, Pill } from '../../atoms'
import { DebitCardRow } from '../../molecules'

export function DebitCardsCard({
  call,
  onBlock,
  onReportFraud,
  disabled = false,
}: {
  call: CallSession
  onBlock: (card: DebitCard) => void
  onReportFraud: () => void
  disabled?: boolean
}) {
  return (
    <Card className="gap-4 pt-5" labelledBy="cards-title">
      <div className="flex items-center justify-between gap-2">
        <Heading id="cards-title" size="lg">Kartu nasabah</Heading>
        <Pill tone="orange" size="md">
          Aksi protektif
        </Pill>
      </div>

      {call.cardsLoadStatus === 'error' ? (
        <p role="alert" className="text-sm text-ink">Data kartu tidak dapat dimuat.</p>
      ) : call.cards.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {call.cards.map((card) => (
            <DebitCardRow key={card.id} card={card} onBlock={onBlock} disabled={disabled} />
          ))}
        </ul>
      ) : (
        <p role="status" className="text-sm text-ink-soft">
          {call.cardsLoadStatus === 'ready' ? 'Tidak ada kartu untuk nasabah ini.' : 'Memuat data kartu…'}
        </p>
      )}

      <Divider className="mt-1" />
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5 font-bold">Curiga ada penipuan?</p>
          <p className="mt-0.5 text-[13px] leading-4.5 text-ink-soft">
            {call.fraudReported
              ? 'Laporan fraud tercatat dan Supervisor sudah diberi tahu.'
              : 'Catat sebagai laporan fraud dan beri tahu Supervisor.'}
          </p>
        </div>
        <Button variant="danger" onClick={onReportFraud} disabled={call.fraudReported || disabled} className="min-w-42.5">
          {call.fraudReported ? 'Fraud dilaporkan' : 'Laporkan fraud'}
        </Button>
      </div>
    </Card>
  )
}
