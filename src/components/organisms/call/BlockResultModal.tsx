import { BLOCK_REASON_LABEL } from '../../../hooks/useAgentConsole'
import { timeOfDay } from '../../../utilities/time'
import type { BlockResult } from '../../../types'
import { Button, CheckIcon } from '../../atoms'
import { Modal } from '../../molecules'

// Design: "Hasil – Berhasil Diblokir" of "Agent – Blokir Kartu Instan".

export function BlockResultModal({
  result,
  onClose,
  onCreateReplacementTicket,
}: {
  result: BlockResult | null
  onClose: () => void
  onCreateReplacementTicket: () => void
}) {
  return (
    <Modal open={result !== null} onClose={onClose} labelledBy="block-result-title" className="max-w-90">
      {result && (
        <>
          <div className="relative isolate overflow-hidden bg-[#72dcd3] px-7 pt-8 pb-6">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
              <div className="absolute -top-20 left-55 size-50 rounded-full bg-[#99e4dd]" />
              <div className="absolute top-22.5 -left-15 size-35 rounded-full bg-[#c2f0ed]" />
            </div>
            <span className="grid size-14 place-items-center rounded-full bg-white text-[#138a84]">
              <CheckIcon className="h-4.5 w-6.5" />
            </span>
            <h2 id="block-result-title" className="mt-3 text-xl leading-6.5 font-bold">
              Kartu berhasil diblokir
            </h2>
          </div>
          <div className="flex flex-col gap-5 p-7">
            <div>
              <p className="text-xs leading-4.5 text-ink-soft">Nomor referensi blokir</p>
              <p className="mt-0.5 text-lg leading-5.5 font-semibold tabular-nums">{result.ref}</p>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs leading-4.5 text-ink-soft">Alasan</dt>
                <dd className="mt-0.5 text-[15px] leading-5.5 font-semibold">
                  {BLOCK_REASON_LABEL[result.reason]}
                </dd>
              </div>
              <div>
                <dt className="text-xs leading-4.5 text-ink-soft">Waktu</dt>
                <dd className="mt-0.5 text-[15px] leading-5.5 font-semibold tabular-nums">{timeOfDay(result.at)}</dd>
              </div>
            </dl>
            <p className="rounded-2xl bg-[#ece6fa] px-4 py-3 text-[13px] leading-5 font-medium text-[#5b43a6]">
              Kartu aksi otomatis tampil di layar nasabah selama panggilan.
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="primary" className="h-11 w-full" onClick={onCreateReplacementTicket} data-autofocus>
                Buat tiket kartu pengganti
              </Button>
              <Button variant="outline" className="h-11 w-full" onClick={onClose}>
                Tutup
              </Button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
