import type { DebitCard } from '../../types'
import { Button, CardArt, Pill } from '../atoms'

/** One debit card with its status and the block action. */
export function DebitCardRow({ card, onBlock, disabled = false }: { card: DebitCard; onBlock: (card: DebitCard) => void; disabled?: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-3.5">
      <CardArt art={card.art} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm leading-5 font-bold">{card.name}</p>
        <p className="mt-0.5 text-[13px] leading-4.5 text-ink-soft tabular-nums">{card.maskedNumber}</p>
      </div>
      {card.status === 'ACTIVE' ? (
        <>
          <Pill tone="mint" dot size="md">
            Aktif
          </Pill>
          <Button variant="dangerOutline" size="sm" onClick={() => onBlock(card)} disabled={disabled} className="ml-auto w-31">
            Blokir kartu
          </Button>
        </>
      ) : (
        <>
          <Pill tone="red" dot size="md">
            Diblokir
          </Pill>
          <span className="ml-auto w-31 text-right text-xs leading-4.5 font-semibold text-ink-soft">{card.blockRef}</span>
        </>
      )}
    </li>
  )
}
