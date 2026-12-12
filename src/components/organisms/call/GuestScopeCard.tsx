import { MAX_VERIFY_ATTEMPTS } from '../../../hooks/useAgentConsole'
import type { CallSession } from '../../../types'
import { Divider, Heading, Pill } from '../../atoms'
import { ChecklistItem } from '../../molecules'

const ALLOWED = ['Blokir kartu instan', 'Laporkan fraud', 'Buat Mini-Ticket']

const DENIED = ['Buka blokir kartu', 'Transfer dana', 'Ganti nomor HP']

export function GuestScopeCard({ call }: { call: CallSession }) {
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
          {ALLOWED.map((item) => (
            <ChecklistItem key={item} state={call.verified ? 'done' : 'todo'} size="sm">
              {item}
            </ChecklistItem>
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
