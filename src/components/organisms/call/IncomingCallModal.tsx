import { RING_SECONDS } from '../../../hooks/useAgentConsole'
import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import { formatClock } from '../../../utilities/time'
import type { Caller } from '../../../types'
import { Button, Pill } from '../../atoms'
import { CountdownRing, DataItem, Modal } from '../../molecules'

// Design: "Agent – Panggilan Masuk (Screen-Pop)".

type IncomingCallModalProps = {
  caller: Caller | null
  secondsLeft: number
  /** Seconds the caller has waited, including time in the queue. */
  waitSeconds: number
  onAnswer: () => void
  onReject: () => void
  pendingAction?: string
}

export function IncomingCallModal({ caller, secondsLeft, waitSeconds, onAnswer, onReject, pendingAction }: IncomingCallModalProps) {
  if (!caller) return null
  const guest = caller.mode === 'GUEST'

  return (
    <Modal open onClose={() => { if (!pendingAction) onReject() }} labelledBy="incoming-title" role="alertdialog" closeOnBackdrop={false} className="max-w-140">
      <div className="relative isolate overflow-hidden bg-orange px-4 py-6 sm:px-8 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-30 -right-20 size-65 rounded-full bg-[#fea86b]" />
          <div className="absolute top-30 -left-20 size-50 rounded-full bg-[#f9a9f9]" />
          <div className="absolute top-22.5 -right-25 size-55 rounded-full border-40 border-lime" />
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap sm:gap-6">
          <CountdownRing secondsLeft={secondsLeft} total={RING_SECONDS} />

          <div className="min-w-0">
            <p className="text-sm leading-5 font-medium">Panggilan masuk</p>
            <h2 id="incoming-title" className="mt-1 break-words text-2xl leading-8 sm:text-[28px] sm:leading-9 font-bold">
              {caller.name}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill tone="dark" dot={caller.emergency} size="md">
                {categoryLabel(caller.category)}
                {caller.emergency ? ' · Darurat' : ''}
              </Pill>
              <Pill tone={guest ? 'purple' : 'mint'} size="md">
                {CALLER_MODE_LABEL[caller.mode]}
              </Pill>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-4 sm:p-8">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
          <DataItem size="md" label="Mode" value={guest ? 'Tamu (belum login)' : 'Nasabah login di wondr'} />
          {!guest && <DataItem size="md" label="CIF" value={caller.maskedCif ?? '—'} />}
          <DataItem size="md" label="Antrean" value={caller.queuePosition ? `${caller.queue} · posisi ${caller.queuePosition}` : caller.queue} />
          <DataItem size="md" label="Waktu tunggu" value={formatClock(waitSeconds)} />
        </dl>

        <p className="rounded-2xl bg-[#f4f8cf] px-4 py-3 text-[13px] leading-5">
          {guest
            ? 'Tamu wajib diverifikasi (3 kesempatan) sebelum aksi protektif.'
            : 'Identitas nasabah terhubung otomatis dari aplikasi wondr — tidak perlu verifikasi ulang.'}{' '}
          Jika tidak dijawab dalam {RING_SECONDS} detik, panggilan kembali ke posisi antreannya dan status Anda menjadi
          Istirahat.
        </p>

        <div>
          <p className="text-[13px] leading-4.5 font-bold">Alasan menelepon</p>
          <p className="mt-1 text-sm leading-5">
            <span className="font-semibold">{categoryLabel(caller.category)}</span>
            {caller.complaint && <span className="text-ink-soft"> · {caller.complaint}</span>}
          </p>
          <p className="mt-0.5 text-xs leading-4 text-ink-soft">Dipilih nasabah di aplikasi wondr sebelum menelepon.</p>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3 sm:gap-6">
          <Button variant="outline" size="lg" onClick={onReject} disabled={Boolean(pendingAction)}>
            {pendingAction === 'reject' ? 'Menolak…' : 'Tolak'}
          </Button>
          <Button variant="primary" size="lg" onClick={onAnswer} disabled={Boolean(pendingAction)} data-autofocus>
            {pendingAction === 'answer' ? 'Menjawab…' : 'Jawab'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
