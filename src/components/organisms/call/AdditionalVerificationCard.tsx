import { useId, useState, type FormEvent } from 'react'
import { MAX_VERIFY_ATTEMPTS } from '../../../hooks/useAgentConsole'
import { shortDate } from '../../../utilities/date'
import { hourMinute } from '../../../utilities/time'
import { transactionAmount, transactionTitle } from '../../../utilities/transactions'
import type { CallSession, Transaction, TransactionCheck, TransactionDecision, TransactionQuery } from '../../../types'
import { Button, Card, CheckCircleIcon, Heading, LockIcon, PaymentCardIcon, Pill, TextInput } from '../../atoms'

// Design: "Card/Verifikasi tambahan" of "Tamu · 2 Blokir kartu → Verifikasi tambahan" and its locked
// version of "Tamu · 1 Verifikasi identitas".

/** The action a verified guest asked for, which waits for the transaction check. */
export type GuestGoal = 'block' | 'fraud' | 'transfer'

const GOAL_LABEL: Record<GuestGoal, string> = {
  block: 'Nasabah meminta blokir kartu',
  fraud: 'Nasabah ingin melaporkan fraud',
  transfer: 'Nasabah melaporkan transaksi gagal',
}

/** Transactions the caller must name correctly before the agent can confirm; fewer when the list is shorter. */
const REQUIRED_MATCHES = 2

type Proof = 'account' | 'card'
const PROOF: Record<Proof, { label: string; note: string; placeholder: string; min: number; max: number; hint: string }> = {
  account: {
    label: 'Nomor rekening', note: 'Nomor lengkap', placeholder: 'Contoh: 1234567890', min: 1, max: 20,
    hint: 'Minta nasabah menyebutkan nomor rekeningnya.',
  },
  card: {
    label: 'Nomor kartu', note: '4 digit terakhir', placeholder: 'Contoh: 1234', min: 4, max: 4,
    hint: 'Minta nasabah membacakan 4 digit terakhir di kartu fisik. Jangan pernah meminta PIN, CVV, atau OTP.',
  },
}

export function AdditionalVerificationLocked() {
  return (
    <section aria-labelledby="extra-locked-title" className="flex flex-wrap items-center gap-4 rounded-[20px] border border-[#d4d4d4] bg-white p-5 sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ffe9da] text-[#a44c00]">
        <LockIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-50">
        <Heading id="extra-locked-title">Verifikasi tambahan</Heading>
        <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">
          Setelah identitas terverifikasi, cocokkan nomor rekening atau kartu, lalu transaksi terakhir nasabah.
        </p>
      </div>
      <Pill tone="muted" size="md">Terkunci</Pill>
    </section>
  )
}

/** The transactions stay in this card's state only: they must never be stored. */
type Lookup = { proof: Proof; lastDigits: string; transactions: Transaction[] }

export function AdditionalVerificationCard({
  call,
  goal,
  onCancel,
  onCheck,
  onDecide,
  pendingAction,
  disabled = false,
}: {
  call: CallSession
  goal: GuestGoal
  onCancel: () => void
  /** Resolves to undefined when the request failed; the error is shown elsewhere. */
  onCheck: (query: TransactionQuery) => Promise<TransactionCheck | undefined>
  onDecide: (confirmed: boolean) => Promise<TransactionDecision | undefined>
  pendingAction?: string
  disabled?: boolean
}) {
  const [lookup, setLookup] = useState<Lookup | null>(null)
  const [ticked, setTicked] = useState<ReadonlySet<number>>(new Set())
  const [rejected, setRejected] = useState(false)
  const left = MAX_VERIFY_ATTEMPTS - call.attempts.filter((item) => !item.ok).length
  const required = Math.min(REQUIRED_MATCHES, lookup?.transactions.length ?? 0)

  const check = async (proof: Proof, digits: string) => {
    setRejected(false)
    const result = await onCheck(proof === 'account' ? { accountNumber: digits } : { cardLast4: digits })
    if (result?.match) {
      setTicked(new Set())
      setLookup({ proof, lastDigits: digits.slice(-4), transactions: result.transactions ?? [] })
    }
    return result
  }
  const reject = async () => {
    if (!await onDecide(false)) return
    setLookup(null)
    setRejected(true)
  }
  const toggle = (index: number) => setTicked((previous) => {
    const next = new Set(previous)
    if (!next.delete(index)) next.add(index)
    return next
  })

  return (
    <Card labelledBy="extra-title" className="gap-5 sm:p-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading id="extra-title" size="xl">Verifikasi tambahan</Heading>
          <Pill tone="orange" size="md">Langkah 2 dari 2</Pill>
        </div>
        <p className="mt-1 text-[13px] leading-5 text-ink-soft">
          Cocokkan nomor rekening atau kartu ke Core Banking, lalu tanyakan transaksi terakhir nasabah.
        </p>
      </div>

      <div className="flex gap-3 rounded-[14px] bg-[#ffe9da] p-4">
        <PaymentCardIcon className="size-5 shrink-0 text-[#a44c00]" />
        <div className="min-w-0 text-[13px] leading-5">
          <p className="text-sm font-bold">{GOAL_LABEL[goal]}</p>
          <p className="mt-0.5">
            {left === 1
              ? 'Kesempatan terakhir: jika tidak cocok, semua aksi protektif terkunci untuk panggilan ini.'
              : `Sisa ${left} dari ${MAX_VERIFY_ATTEMPTS} kesempatan, dihitung bersama verifikasi identitas.`}
          </p>
        </div>
      </div>

      {rejected && (
        <p role="alert" className="rounded-[14px] bg-[#fde8e8] px-4 py-3 text-[13px] leading-5 text-[#b42318]">
          Transaksi ditandai tidak cocok. Cocokkan nomor lagi untuk mengulang.
        </p>
      )}

      {lookup ? (
        <>
          <div className="flex flex-col gap-2" role="group" aria-label={PROOF[lookup.proof].label}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] leading-5 font-medium">{PROOF[lookup.proof].label}</p>
              <button type="button" onClick={() => setLookup(null)} disabled={disabled} className="rounded-full px-2 text-xs leading-5 font-medium text-[#a44c00] hover:bg-surface disabled:opacity-50">
                Ganti nomor
              </button>
            </div>
            <p className="flex h-12 items-center justify-between rounded-[14px] border border-[#2fb67c] bg-[#e3f6ec] px-4 text-sm tabular-nums">
              •••• {lookup.lastDigits}
              <span className="flex items-center gap-2 text-[13px] font-medium text-[#1b7a50]">Cocok<CheckCircleIcon className="size-5 text-[#2fb67c]" /></span>
            </p>
          </div>
          <TransactionList transactions={lookup.transactions} ticked={ticked} onToggle={toggle} disabled={disabled} />
        </>
      ) : (
        <>
          <ProofField proof="account" disabled={disabled} onCheck={check} />
          <div className="flex items-center gap-3 text-xs leading-4 font-medium text-ink-soft">
            <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
            atau
            <span aria-hidden="true" className="h-px flex-1 bg-hairline" />
          </div>
          <ProofField proof="card" disabled={disabled} onCheck={check} />
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4d4d4] pt-4">
        <div className="min-w-0 flex-1 basis-45" aria-live="polite">
          <p className="text-[13px] leading-5 font-medium">
            {!lookup ? 'Belum ada nomor yang cocok' : required === 0 ? 'Tidak ada transaksi untuk dicocokkan' : `${ticked.size} transaksi cocok`}
          </p>
          <p className="text-xs leading-4 text-ink-soft">
            {!lookup
              ? 'Cukup salah satu: rekening atau kartu'
              : ticked.size < required ? `Centang minimal ${required} transaksi` : '“Tidak cocok” memakai 1 kesempatan'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onCancel} disabled={disabled} className="h-11 rounded-full px-5 text-[13px] font-medium text-[#a44c00] hover:bg-surface disabled:opacity-50">
            Batal
          </button>
          {lookup && (
            <>
              <Button variant="dangerOutline" onClick={reject} disabled={disabled} className="h-11 text-[13px]">Tidak cocok</Button>
              <Button variant="primary" onClick={() => onDecide(true)} disabled={ticked.size < required || disabled} className="h-11 text-[13px]">
                {pendingAction === 'decideTransactions' ? 'Menyimpan…' : 'Cocok, lanjutkan'}
              </Button>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}

function ProofField({
  proof,
  disabled,
  onCheck,
}: {
  proof: Proof
  disabled: boolean
  onCheck: (proof: Proof, digits: string) => Promise<TransactionCheck | undefined>
}) {
  const id = useId()
  const [digits, setDigits] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string>()
  const { label, note, placeholder, min, max, hint } = PROOF[proof]

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (digits.length < min || disabled) return
    setChecking(true)
    const result = await onCheck(proof, digits)
    setChecking(false)
    if (result && !result.match) setError(`${label} tidak cocok dengan data nasabah. Sisa ${result.attemptsLeft} kesempatan.`)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] leading-5 font-medium">{label}</label>
        <span className="text-xs leading-4 text-ink-soft">{note}</span>
      </div>
      <div className="flex gap-2">
        <TextInput
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={digits}
          disabled={disabled}
          onChange={(event) => {
            const typed = event.target.value.replace(/\D/g, '')
            // Someone reading the whole card number out still leaves its last digits.
            setDigits(proof === 'card' ? typed.slice(-max) : typed.slice(0, max))
            setError(undefined)
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-hint`}
          className="min-w-0 flex-1 tabular-nums"
        />
        <Button type="submit" aria-label={`Cocokkan ${label.toLowerCase()}`} disabled={digits.length < min || disabled} className="h-12 text-[13px]">
          {checking ? 'Mencocokkan…' : 'Cocokkan'}
        </Button>
      </div>
      <p id={`${id}-hint`} aria-live="polite" className={`text-xs leading-4 ${error ? 'text-[#b42318]' : 'text-ink-soft'}`}>{error ?? hint}</p>
    </form>
  )
}

function TransactionList({ transactions, ticked, onToggle, disabled }: {
  transactions: Transaction[]
  ticked: ReadonlySet<number>
  onToggle: (index: number) => void
  disabled: boolean
}) {
  return (
    <fieldset disabled={disabled} aria-describedby="trx-note">
      <legend className="text-[13px] leading-5 font-medium">Transaksi terakhir</legend>
      <p id="trx-note" className="mt-1 text-xs leading-4 text-ink-soft">
        {transactions.length > 0
          ? 'Minta nasabah menyebutkan transaksinya, lalu centang yang cocok. Jangan membacakan daftar ini.'
          : 'Tidak ada transaksi dalam 90 hari terakhir. Lanjutkan jika nasabah juga menjawab tidak ada transaksi.'}
      </p>
      {transactions.length > 0 && (
        <div className="mt-2 divide-y divide-[#d4d4d4] overflow-hidden rounded-[14px] border border-[#d4d4d4]">
          {transactions.map((item, index) => (
            <label key={index} className="flex cursor-pointer items-center gap-3 px-4 py-3 has-checked:bg-[#ffe9da]">
              <input type="checkbox" checked={ticked.has(index)} onChange={() => onToggle(index)} className="size-5 shrink-0 accent-orange" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-5 font-medium wrap-break-word">{transactionTitle(item)}</span>
                <span className="block text-xs leading-4 text-ink-soft">{shortDate(Date.parse(item.occurredAt))} · {hourMinute(Date.parse(item.occurredAt))}</span>
              </span>
              <span className={`shrink-0 text-[13px] leading-5 font-medium tabular-nums ${item.direction === 'CREDIT' ? 'text-[#1b7a50]' : ''}`}>{transactionAmount(item)}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}
