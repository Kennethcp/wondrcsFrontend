import type { TicketStatus } from '../../types'

const STEPS = ['Dibuat', 'Diproses', 'Selesai'] as const

function stepIndex(status: TicketStatus) {
  if (status === 'CREATED') return 0
  if (status === 'IN_PROGRESS' || status === 'WAITING_CUSTOMER') return 1
  return 2
}

/** The 3-step tracker shown to the customer in the wondr app. */
export function TicketProgress({ status }: { status: TicketStatus }) {
  const current = stepIndex(status)
  return (
    <div className="rounded-2xl bg-surface p-5">
      <p className="text-[13px] leading-4.5 font-bold">Progres di aplikasi nasabah</p>
      {status === 'CANCELLED' ? (
        <p className="mt-2 text-[13px] text-ink-soft">Tiket dibatalkan dan tidak lagi tampil sebagai aktif di aplikasi.</p>
      ) : (
        <ol className="mt-4 grid grid-cols-3 gap-2">
          {STEPS.map((step, i) => {
            const done = i < current || status === 'COMPLETED'
            const now = i === current && status !== 'COMPLETED'
            return (
              <li key={step} className="flex flex-col gap-2">
                <span className={`h-2 rounded-full ${done ? 'bg-[#2bb3a8]' : now ? 'bg-orange' : 'bg-[#ededed]'}`} aria-hidden="true" />
                <span className={`text-[13px] leading-4.5 ${done || now ? 'font-bold' : 'text-ink-soft'}`}>
                  {step}
                  {now && status === 'WAITING_CUSTOMER' && (
                    <span className="mt-0.5 block text-xs font-medium text-[#b8541a]">Tampil ke nasabah: Butuh konfirmasi Anda</span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
