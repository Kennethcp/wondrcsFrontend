import { useId, useState } from 'react'
import { BLOCK_REASON_LABEL } from '../../../hooks/useAgentConsole'
import type { BlockReason, DebitCard } from '../../../types'
import { Button, CardArt } from '../../atoms'
import { Modal } from '../../molecules'

// Design: "Modal Blokir Kartu" of "Agent – Blokir Kartu Instan".

const REASONS: BlockReason[] = ['LOST', 'STOLEN', 'FRAUD', 'OTHER']

export function BlockCardModal({
  card,
  ownerName,
  onCancel,
  onConfirm,
  pending = false,
}: {
  card: DebitCard | null
  ownerName: string
  onCancel: () => void
  onConfirm: (reason: BlockReason) => void
  pending?: boolean
}) {
  return (
    <Modal open={card !== null} onClose={() => { if (!pending) onCancel() }} labelledBy="block-title" className="max-w-140">
      {/* Remount the form for each card so it starts empty. */}
      {card && <BlockCardForm key={card.id} card={card} ownerName={ownerName} onCancel={onCancel} onConfirm={onConfirm} pending={pending} />}
    </Modal>
  )
}

function BlockCardForm({
  card,
  ownerName,
  onCancel,
  onConfirm,
  pending,
}: {
  card: DebitCard
  ownerName: string
  onCancel: () => void
  onConfirm: (reason: BlockReason) => void
  pending: boolean
}) {
  const id = useId()
  const [reason, setReason] = useState<BlockReason>('LOST')

  return (
    <form
      className="flex flex-col p-4 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault()
        if (!pending) onConfirm(reason)
      }}
    >
      <h2 id="block-title" className="text-2xl leading-8 font-bold">
        Blokir kartu instan
      </h2>
      <p className="mt-1.5 text-sm leading-5 text-ink-soft">Kartu langsung tidak bisa dipakai untuk transaksi apa pun.</p>

      <div className="mt-5.5 flex items-center gap-4 rounded-[18px] bg-surface p-4">
        <CardArt art={card.art} large />
        <div className="min-w-0">
          <p className="text-[15px] leading-5.5 font-bold">{card.name}</p>
          <p className="mt-0.5 truncate text-[13px] leading-4.5 text-ink-soft">
            {card.maskedNumber} · {ownerName}
          </p>
        </div>
      </div>

      <fieldset className="mt-6" disabled={pending}>
        <legend className="text-sm leading-5 font-bold">Alasan pemblokiran</legend>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {REASONS.map((r) => {
            const selected = r === reason
            return (
              <label
                key={r}
                className={`flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-3 sm:gap-3 sm:px-4 transition has-focus-visible:ring-4 has-focus-visible:ring-ink/20 ${
                  selected ? 'bg-[#f4f8cf] ring-2 ring-[#6b7410]' : 'bg-white ring-[1.5px] ring-hairline hover:bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-reason`}
                  value={r}
                  checked={selected}
                  onChange={() => setReason(r)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`grid size-5 shrink-0 place-items-center rounded-full border-2 bg-white ${
                    selected ? 'border-ink' : 'border-[#bdbdbd]'
                  }`}
                >
                  {selected && <span className="size-2.5 rounded-full bg-ink" />}
                </span>
                <span className="text-[15px] leading-5 font-bold">{BLOCK_REASON_LABEL[r]}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <p className="mt-4 rounded-2xl bg-[#ffe9da] px-4 py-3 text-[13px] leading-5 text-[#8a3d0f]">
        Blokir tidak bisa dibatalkan oleh Agent. Kartu pengganti diajukan lewat tiket Penggantian kartu.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6">
        <Button variant="outline" size="lg" onClick={onCancel} disabled={pending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" size="lg" disabled={pending}>
          {pending ? 'Memblokir kartu…' : 'Blokir sekarang'}
        </Button>
      </div>
    </form>
  )
}
