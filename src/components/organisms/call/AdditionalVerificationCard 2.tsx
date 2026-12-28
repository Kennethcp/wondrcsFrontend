import { useId, useState, type FormEvent } from 'react'
import { SAMPLE_TRANSACTIONS } from '../../../data/sample'
import { cardsMatching, PROOF_DIGITS, PROOF_LABEL, type CardProof } from '../../../utilities/cardVerification'
import { timeOfDay } from '../../../utilities/time'
import type { CallSession, DebitCard } from '../../../types'
import { Button, Card, CheckCircleIcon, Heading, LockIcon, PaymentCardIcon, Pill, TextInput } from '../../atoms'
import { LoadingSkeleton } from '../../molecules'

// Design: "Card/Verifikasi tambahan" of "Tamu · 2 Blokir kartu → Verifikasi tambahan" and its locked
// version of "Tamu · 1 Verifikasi identitas".

export function AdditionalVerificationLocked() {
  return (
    <section aria-labelledby="extra-locked-title" className="flex flex-wrap items-center gap-4 rounded-[20px] border border-[#d4d4d4] bg-white p-5 sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ffe9da] text-[#a44c00]">
        <LockIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-50">
        <Heading id="extra-locked-title">Verifikasi tambahan</Heading>
        <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">
          Muncul hanya jika nasabah meminta Blokir kartu instan: cocokkan nomor rekening atau nomor kartu.
        </p>
      </div>
      <Pill tone="muted" size="md">Terkunci</Pill>
    </section>
  )
}

type Match = { proof: CardProof; digits: string; at: number; cards: DebitCard[] }

export function AdditionalVerificationCard({
  call,
  onCancel,
  onBlock,
  onRetry,
  disabled = false,
}: {
  call: CallSession
  onCancel: () => void
  /** The caller proved the card is theirs: go on to block it. */
  onBlock: (card: DebitCard) => void
  onRetry: () => void
  disabled?: boolean
}) {
  const [match, setMatch] = useState<Match | null>(null)
  const [chosenId, setChosenId] = useState<string | null>(null)
  const active = match?.cards.filter((card) => card.status === 'ACTIVE') ?? []
  const chosen = active.length === 1 ? active[0] : active.find((card) => card.id === chosenId)

  const check = (proof: CardProof, digits: string) => {
    const cards = cardsMatching(call.cards, proof, digits)
    if (cards.length === 0) return `${PROOF_LABEL[proof]} tidak cocok dengan data nasabah. Minta nasabah mengulang.`
    if (cards.every((card) => card.status === 'BLOCKED')) return 'Nomor cocok, tetapi kartunya sudah diblokir.'
    setMatch({ proof, digits, at: Date.now(), cards })
    setChosenId(null)
  }

  return (
    <Card labelledBy="extra-title" className="gap-5 sm:p-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading id="extra-title" size="xl">Verifikasi tambahan</Heading>
          <Pill tone="orange" size="md">Langkah 2 dari 2</Pill>
        </div>
        <p className="mt-1 text-[13px] leading-5 text-ink-soft">
          Cocokkan jawaban nasabah dengan data Core Banking. Nilai asli tidak ditampilkan ke agent.
        </p>
      </div>

      <div className="flex gap-3 rounded-[14px] bg-[#ffe9da] p-4">
        <PaymentCardIcon className="size-5 shrink-0 text-[#a44c00]" />
        <div className="min-w-0 text-[13px] leading-5">
          <p className="text-sm font-bold">Nasabah meminta Blokir kartu instan</p>
          <p className="mt-0.5">
            Identitas sudah terverifikasi. Cocokkan salah satu, nomor rekening atau nomor kartu, untuk lanjut memblokir kartu.
          </p>
        </div>
      </div>

      {call.cardsLoadStatus === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p>Data kartu tidak dapat dimuat, jadi nomor belum bisa dicocokkan.</p>
          <Button size="sm" onClick={onRetry} disabled={disabled}>Coba lagi</Button>
        </div>
      ) : call.cardsLoadStatus !== 'ready' ? (
        <LoadingSkeleton message="Memuat data kartu…" />
      ) : call.cards.length === 0 ? (
        <p className="text-sm text-ink-soft">Tidak ada kartu untuk nasabah ini.</p>
      ) : (
        <>
          <ProofField
            proof="account"
            hint="Minta nasabah menyebutkan nomor rekening kartunya."
            match={match?.proof === 'account' ? match : null}
            otherMatched={match?.proof === 'card'}
            disabled={disabled}
            onCheck={check}
          />
          <div className="flex items-center gap-3 text-xs leading-4 font-medium text-ink-soft">
            <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
            atau
            <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
          </div>
          <ProofField
            proof="card"
            hint="Minta nasabah membacakan nomor di kartu fisik. Jangan pernah meminta PIN, CVV, atau OTP."
            match={match?.proof === 'card' ? match : null}
            otherMatched={match?.proof === 'account'}
            disabled={disabled}
            onCheck={check}
          />
          {active.length > 1 && (
            <fieldset disabled={disabled}>
              <legend className="text-[13px] leading-5 font-medium">Pilih kartu yang akan diblokir</legend>
              <div className="mt-2 divide-y divide-hairline overflow-hidden rounded-[14px] border border-hairline">
                {active.map((card) => (
                  <label key={card.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 has-checked:bg-[#ffe9da]">
                    <input type="radio" name="card-to-block" checked={card.id === chosen?.id} onChange={() => setChosenId(card.id)} className="size-4.5 shrink-0 accent-orange" />
                    <span className="min-w-0 text-[13px] leading-5 font-medium">{card.name}<span className="block text-xs leading-4 font-normal text-ink-soft tabular-nums">{card.maskedNumber}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </>
      )}

      <SampleTransactions />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4d4d4] pt-4">
        <div className="min-w-0 flex-1 basis-45" aria-live="polite">
          <p className="text-[13px] leading-5 font-medium">{match ? `${PROOF_LABEL[match.proof]} cocok` : 'Belum ada nomor yang cocok'}</p>
          <p className="text-xs leading-4 text-ink-soft">
            {!match ? 'Cukup salah satu: rekening atau kartu' : chosen ? `Siap blokir ${chosen.maskedNumber}` : 'Pilih kartu yang akan diblokir'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onCancel} disabled={disabled} className="h-11 rounded-full px-5 text-[13px] font-medium text-[#a44c00] hover:bg-surface disabled:opacity-50">
            Batal
          </button>
          <Button variant="primary" onClick={() => chosen && onBlock(chosen)} disabled={!chosen || disabled} className="h-11 text-[13px]">
            Verifikasi &amp; blokir kartu
          </Button>
        </div>
      </div>
    </Card>
  )
}

function ProofField({
  proof,
  hint,
  match,
  otherMatched,
  disabled,
  onCheck,
}: {
  proof: CardProof
  hint: string
  match: Match | null
  otherMatched: boolean
  disabled: boolean
  /** Returns the reason when the digits do not match. */
  onCheck: (proof: CardProof, digits: string) => string | undefined
}) {
  const id = useId()
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string>()
  const label = PROOF_LABEL[proof]

  if (match) {
    return (
      <div className="flex flex-col gap-2" role="group" aria-label={label}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] leading-5 font-medium">{label}</p>
          <Pill tone="good" size="md">Cocok</Pill>
        </div>
        <p className="flex h-12 items-center justify-between rounded-[14px] border border-[#2fb67c] bg-[#e3f6ec] px-4 text-sm tabular-nums">
          •••• •••• {match.digits}
          <CheckCircleIcon className="size-5 text-[#2fb67c]" />
        </p>
        <p className="text-xs leading-4 text-ink-soft">{PROOF_DIGITS} digit terakhir cocok · dicocokkan {timeOfDay(match.at)}</p>
      </div>
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (digits.length === PROOF_DIGITS && !disabled) setError(onCheck(proof, digits))
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] leading-5 font-medium">{label}</label>
        <span className="text-xs leading-4 text-ink-soft">{otherMatched ? 'Tidak wajib' : `${PROOF_DIGITS} digit terakhir`}</span>
      </div>
      <div className="flex gap-2">
        <TextInput
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Contoh: 1234"
          value={digits}
          disabled={disabled}
          onChange={(event) => {
            // Someone reading the whole number out still leaves the last digits.
            setDigits(event.target.value.replace(/\D/g, '').slice(-PROOF_DIGITS))
            setError(undefined)
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint`}
          className="min-w-0 flex-1 tabular-nums"
        />
        <Button type="submit" aria-label={`Cocokkan ${label.toLowerCase()}`} disabled={digits.length !== PROOF_DIGITS || disabled} className="h-12 text-[13px]">
          Cocokkan
        </Button>
      </div>
      <p id={`${id}-hint`} aria-live="polite" className={`text-xs leading-4 ${error ? 'text-[#b42318]' : 'text-ink-soft'}`}>{error ?? hint}</p>
    </form>
  )
}

/** Sample list only: there is no transactions endpoint, so ticking these changes nothing. */
function SampleTransactions() {
  return (
    <div role="group" aria-labelledby="sample-trx-title" aria-describedby="sample-trx-note">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="sample-trx-title" className="text-[13px] leading-5 font-medium">Transaksi terakhir</p>
        <Pill tone="muted" size="md">Data contoh</Pill>
      </div>
      <p id="sample-trx-note" className="mt-1 text-xs leading-4 text-ink-soft">
        Bukan transaksi nasabah ini dan tidak menentukan hasil verifikasi. Jangan ditanyakan ke nasabah.
      </p>
      <div className="mt-2 divide-y divide-[#d4d4d4] overflow-hidden rounded-[14px] border border-[#d4d4d4]">
        {SAMPLE_TRANSACTIONS.map((item) => (
          <label key={item.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 has-checked:bg-[#ffe9da]">
            <input type="checkbox" className="size-5 shrink-0 accent-orange" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] leading-5 font-medium">{item.title}</span>
              <span className="block text-xs leading-4 text-ink-soft">{item.at}</span>
            </span>
            <span className={`shrink-0 text-[13px] leading-5 font-medium tabular-nums ${item.incoming ? 'text-[#1b7a50]' : ''}`}>{item.amount}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
