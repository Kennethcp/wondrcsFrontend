import { formatClock } from '../../../utilities/time'
import type { AgentStatus } from '../../../types'
import { Button, Dot } from '../../atoms'

const STATUS_COPY: Record<AgentStatus, { pill: string; dot: string; desc: string; timerLabel: string }> = {
  available: {
    pill: 'Tersedia untuk menerima panggilan',
    dot: 'bg-teal',
    desc: 'Panggilan diprioritaskan untuk petugas yang paling lama menunggu. Saat panggilan masuk untuk Anda, pemberitahuan akan muncul otomatis.',
    timerLabel: 'Waktu menunggu',
  },
  away: {
    pill: 'Sedang istirahat',
    dot: 'bg-purple',
    desc: 'Anda tidak menerima panggilan baru. Pilih Tersedia saat siap kembali melayani nasabah.',
    timerLabel: 'Lama istirahat',
  },
  offline: {
    pill: 'Offline',
    dot: 'bg-[#b5b5b5]',
    desc: 'Anda sedang offline. Pilih Tersedia untuk mulai menerima panggilan dari antrean.',
    timerLabel: 'Lama offline',
  },
}

/** "Siap Menerima Panggilan" hero of the Beranda. */
export function ReadyHeroCard({
  greeting,
  status,
  statusSeconds,
  statusSince,
  onTestAudio,
  onToggleBreak,
  statusPending = false,
  testingAudio = false,
}: {
  greeting: string
  status: AgentStatus
  statusSeconds: number
  statusSince: string
  onTestAudio: () => void
  onToggleBreak: () => void
  statusPending?: boolean
  testingAudio?: boolean
}) {
  const copy = STATUS_COPY[status]
  return (
    <section aria-labelledby="home-greeting" className="relative isolate flex h-full flex-col overflow-hidden rounded-3xl bg-orange p-4 shadow-card sm:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-30 -right-21.5 size-70 rounded-full bg-[#fea86b]" />
        <div className="absolute -top-42.5 -right-44 size-70 rounded-full bg-orange" />
        <div className="absolute top-37.5 -right-19 size-50 rounded-full border-32 border-[#deed5c]" />
      </div>

      <span className="inline-flex min-h-6 max-w-full w-fit items-center gap-2 py-1 rounded-full bg-white px-3 text-xs leading-4 font-bold">
        <Dot color={copy.dot} />
        {copy.pill}
      </span>

      <div className="mt-4 flex flex-wrap items-start gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-100 flex-1 basis-64">
          <h1 id="home-greeting" className="text-[30px] leading-9.5 font-bold">
            {greeting}
          </h1>
          <p className="mt-1 text-sm leading-5 font-medium">{copy.desc}</p>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[13px] leading-4.5 font-medium">{copy.timerLabel}</span>
          <span className="text-5xl leading-14 font-bold tabular-nums" role="timer" aria-live="off">
            {formatClock(statusSeconds)}
          </span>
          <span className="text-xs leading-4">sejak {statusSince}</span>
        </div>
      </div>

      <div className="mt-auto border-t border-[#ffb07a] pt-4">
        <div className="flex min-w-0 flex-wrap gap-2">
          <Button variant="white" onClick={onTestAudio} disabled={testingAudio} className="min-w-0 max-w-full whitespace-normal">
            {testingAudio ? 'Menguji audio…' : 'Tes mikrofon dan speaker'}
          </Button>
          <Button variant="dark" onClick={onToggleBreak} disabled={statusPending} className="min-w-0 max-w-full whitespace-normal">
            {statusPending ? 'Mengubah status…' : status === 'available' ? 'Istirahat' : 'Siap menerima panggilan'}
          </Button>
        </div>
      </div>
    </section>
  )
}
