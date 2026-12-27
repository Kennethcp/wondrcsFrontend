import { MAX_VERIFY_ATTEMPTS } from '../../../hooks/useAgentConsole'
import type { CallSession } from '../../../types'
import { CheckMark, Divider, Heading, Pill } from '../../atoms'
import { ChecklistItem } from '../../molecules'
import type { GuestGoal } from './AdditionalVerificationCard'

const DENIED = ['Buka blokir kartu', 'Transfer dana', 'Ganti nomor HP']

type GuestScopeCardProps = {
  call: CallSession
  /** The action the open additional verification is for. */
  goal: GuestGoal | null
  onBlockCard: () => void
  onReportFraud: () => void
  onCreateTicket: () => void
  disabled?: boolean
}

export function GuestScopeCard({ call, goal, onBlockCard, onReportFraud, onCreateTicket, disabled = false }: GuestScopeCardProps) {
  // The server opens both card and fraud actions only after the transaction check.
  const extra = !call.transactionCheckPassed
  const allowed = [
    { label: 'Blokir kartu instan', onSelect: onBlockCard, selected: goal === 'block', done: Boolean(call.lastBlock), extra },
    { label: 'Laporkan fraud', onSelect: onReportFraud, selected: goal === 'fraud', done: call.fraudReported, extra },
    { label: 'Buat Mini-Ticket', onSelect: onCreateTicket, selected: false, done: call.ticketIds.length > 0, extra: false },
  ]
  const locked = !call.verified && call.attempts.length >= MAX_VERIFY_ATTEMPTS
  return (
    <section aria-labelledby="scope-title" className="relative isolate overflow-hidden rounded-[20px] bg-white shadow-card">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-30 overflow-hidden bg-[#c2f0ed]">
        <div className="absolute -top-22.5 left-52.5 size-50 rounded-full bg-[#def4f1]" />
      </div>
      <div className="flex flex-col gap-1 p-6 pb-4">
        <Heading id="scope-title" size="lg">
          Cakupan aksi tamu
        </Heading>
        <p className="text-[13px] leading-4.5 text-ink-soft">Terbuka setelah verifikasi berhasil</p>
        <span className="mt-2.5">
          {call.verified ? (
            <Pill tone="white" dot="bg-teal" size="md">
              Terbuka · terverifikasi
            </Pill>
          ) : locked ? (
            <Pill tone="white" dot="bg-[#e5484d]" size="md">
              Terkunci · verifikasi gagal
            </Pill>
          ) : (
            <Pill tone="white" dot="bg-orange" size="md">
              Terkunci · belum terverifikasi
            </Pill>
          )}
        </span>
      </div>
      <div className="flex flex-col gap-4 px-6 pt-4 pb-6">
        <p className="text-xs leading-4.5 font-bold text-[#138a84]">Diizinkan (protektif)</p>
        <ul className="-mt-1 flex flex-col gap-4.5">
          {allowed.map((action) => (
            <li key={action.label} className="flex min-h-6 items-center justify-between gap-2 text-sm leading-5.5 font-medium">
              {call.verified ? (
                <button
                  type="button"
                  onClick={action.onSelect}
                  aria-pressed={action.extra ? action.selected : undefined}
                  disabled={disabled || (action.label === 'Laporkan fraud' && call.fraudReported)}
                  className={`-mx-2 -my-1 flex items-center gap-2.5 rounded-full px-2 py-1 text-left transition-colors hover:bg-surface disabled:cursor-not-allowed ${action.selected ? 'font-bold' : ''}`}
                >
                  {action.selected ? (
                    <span aria-hidden="true" className="size-4.5 shrink-0 rounded-full border-[5px] border-orange bg-white" />
                  ) : (
                    <CheckMark state={action.done ? 'done' : 'todo'} size="sm" />
                  )}
                  {action.label}
                  {action.done && !action.selected && <span className="sr-only">(sudah dilakukan)</span>}
                </button>
              ) : (
                <span className="flex items-center gap-2.5">
                  <CheckMark state="todo" size="sm" />
                  {action.label}
                </span>
              )}
              {action.extra && <Pill tone="orange">+ Verifikasi</Pill>}
            </li>
          ))}
        </ul>
        <Divider />
        <p className="text-xs leading-4.5 font-bold text-[#b42318]">Tidak tersedia untuk tamu</p>
        <ul className="-mt-1 flex flex-col gap-4.5">
          {DENIED.map((item) => (
            <ChecklistItem key={item} state="denied" size="sm">
              {item}
            </ChecklistItem>
          ))}
        </ul>
      </div>
    </section>
  )
}
