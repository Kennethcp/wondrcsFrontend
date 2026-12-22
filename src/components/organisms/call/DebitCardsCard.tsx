import type { CallSession, DebitCard } from '../../../types'
import { Button, Card, Divider, Heading, Pill } from '../../atoms'
import { DebitCardRow, LoadingSkeleton } from '../../molecules'

export function DebitCardsCard({
  call,
  onBlock,
  onReportFraud,
  onRetry,
  disabled = false,
}: {
  call: CallSession
  onBlock: (card: DebitCard) => void
  onReportFraud: () => void
  onRetry?: () => void
  disabled?: boolean
}) {
  return (
    <Card className="gap-4 pt-5" labelledBy="cards-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id="cards-title" size="lg">Kartu nasabah</Heading>
        <Pill tone="orange" size="md">
          Aksi protektif
        </Pill>
      </div>

      {call.cardsLoadStatus === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink"><p>Data kartu tidak dapat dimuat.</p>{onRetry && <Button size="sm" onClick={onRetry} disabled={disabled}>Coba lagi</Button>}</div>
      ) : call.cards.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {call.cards.map((card) => (
            <DebitCardRow key={card.id} card={card} onBlock={onBlock} disabled={disabled} />
          ))}
        </ul>
      ) : call.cardsLoadStatus === 'ready' ? (
        <p className="text-sm text-ink-soft">Tidak ada kartu untuk nasabah ini.</p>
      ) : <LoadingSkeleton message="Memuat data kartu…" /> }

      <Divider className="mt-1" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5 font-bold">Curiga ada penipuan?</p>
          <p className="mt-0.5 text-[13px] leading-4.5 text-ink-soft">
            {call.fraudReported
              ? 'Laporan fraud tercatat dan Supervisor sudah diberi tahu.'
              : 'Catat sebagai laporan fraud dan beri tahu Supervisor.'}
          </p>
        </div>
        <Button variant="danger" onClick={onReportFraud} disabled={call.fraudReported || disabled} className="max-w-full whitespace-normal sm:min-w-42.5">
          {call.fraudReported ? 'Fraud dilaporkan' : 'Laporkan fraud'}
        </Button>
      </div>
    </Card>
  )
}
