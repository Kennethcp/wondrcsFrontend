import { MAX_VERIFY_ATTEMPTS } from '../../../hooks/useAgentConsole'
import { timeOfDay } from '../../../utilities/time'
import type { CallSession } from '../../../types'
import { Card, CheckIcon, Heading, Pill } from '../../atoms'

// Design: "Card/Identitas terverifikasi" of "Tamu · 2 Blokir kartu → Verifikasi tambahan".

export function GuestVerifiedCard({ call }: { call: CallSession }) {
  // Unknown after a page reload: the server's count also holds failures of the transaction check that came later.
  const attempt = call.attempts.findIndex((item) => item.ok) + 1
  const verifiedAt = call.timeline.findLast((event) => event.code === 'VERIFIED')?.at
  return (
    <Card labelledBy="guest-verified-title" className="sm:px-8">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e3f6ec] text-[#2fb67c]">
          <CheckIcon className="h-3 w-4.5" />
        </span>
        <div className="min-w-0 flex-1 basis-50">
          <Heading id="guest-verified-title" size="lg">Identitas tamu terverifikasi</Heading>
          <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">
            {['Nomor HP, tanggal lahir, dan nama ibu kandung cocok', attempt > 0 && `percobaan ${attempt} dari ${MAX_VERIFY_ATTEMPTS}`, verifiedAt && timeOfDay(verifiedAt)].filter(Boolean).join(' · ')}
          </p>
          {call.transactionCheckPassed && (
            <p className="mt-0.5 text-[13px] leading-5 font-medium text-[#1b7a50]">Transaksi terakhir cocok · blokir kartu dan laporan fraud terbuka</p>
          )}
        </div>
        <Pill tone="good" size="md">Terverifikasi</Pill>
      </div>
    </Card>
  )
}
