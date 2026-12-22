import { useId } from 'react'
import { FLOOR_STATUS_LABEL } from '../../../utilities/labels'
import type { FloorView } from '../../../utilities/supervisor'
import { Avatar, Button } from '../../atoms'
import { Modal } from '../../molecules'

/** Confirms taking an agent out of routing. */
export function ForceOfflineModal({
  view,
  pending = false,
  onConfirm,
  onClose,
}: {
  view: FloorView | null
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const id = useId()
  const onCall = view?.status === 'BUSY'
  return (
    <Modal open={view !== null} onClose={() => { if (!pending) onClose() }} labelledBy={id} role="alertdialog" className="max-w-110 p-7">
      {view && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Avatar initials={view.agent.initials} tone="purple" />
            <div>
              <h2 id={id} className="text-xl leading-7 font-bold">
                Paksa offline {view.agent.name}?
              </h2>
              <p className="text-[13px] text-ink-soft">
                {view.agent.code ?? view.agent.id} · saat ini {FLOOR_STATUS_LABEL[view.status]}
              </p>
            </div>
          </div>
          <p className="text-sm leading-5.5 text-ink-soft">
            Agent tidak akan menerima panggilan baru sampai login kembali.
            {onCall && ' Panggilan yang sedang berjalan akan diakhiri dan dicatat sebagai gagal.'} Tindakan ini tercatat di log audit.
          </p>
          <div className="flex justify-end gap-2">
            <Button onClick={onClose} disabled={pending} data-autofocus>
              Batal
            </Button>
            <Button variant="danger" onClick={onConfirm} disabled={pending}>
              {pending ? 'Memproses…' : onCall ? 'Akhiri panggilan & offline' : 'Paksa offline'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
