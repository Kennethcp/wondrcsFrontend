import { useId, useState } from 'react'
import { MAX_TICKET_TEXT, validateText } from '../../../utilities/validation'
import type { Ticket } from '../../../types'
import { Button, TextArea } from '../../atoms'
import { Field, Modal } from '../../molecules'

export type TicketStatusAction = 'COMPLETED' | 'WAITING_CUSTOMER'

const MAX_LENGTH = MAX_TICKET_TEXT

const COPY: Record<TicketStatusAction, {
  title: string
  description: string
  label: string
  placeholder: string
  hint: string
  submit: string
  sending: string
}> = {
  COMPLETED: {
    title: 'Selesaikan tiket',
    description: 'Status tiket berubah menjadi Selesai dan progres di aplikasi nasabah ikut diperbarui.',
    label: 'Catatan penyelesaian',
    placeholder: 'Contoh: Dana transfer ganda sudah dikembalikan ke rekening nasabah pada 14/12.',
    hint: 'Tuliskan tindakan yang diambil dan hasil akhirnya.',
    submit: 'Simpan dan selesaikan',
    sending: 'Menyimpan…',
  },
  WAITING_CUSTOMER: {
    title: 'Minta konfirmasi nasabah',
    description: 'Tiket ditandai Butuh konfirmasi sampai nasabah merespons. Pesan di bawah dikirim ke nasabah.',
    label: 'Pesan untuk nasabah',
    placeholder: 'Contoh: Mohon konfirmasi alamat pengiriman kartu pengganti Anda.',
    hint: 'Pesan ini tampil di aplikasi wondr nasabah.',
    submit: 'Kirim permintaan',
    sending: 'Mengirim…',
  },
}

/** Asks for the note a status change needs. Remount per ticket. */
export function TicketStatusModal({
  ticket,
  action,
  onSubmit,
  onClose,
}: {
  ticket: Ticket
  action: TicketStatusAction | null
  /** Resolves true when the change was saved; the modal then closes. */
  onSubmit: (action: TicketStatusAction, text: string) => Promise<boolean>
  onClose: () => void
}) {
  const id = useId()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [touched, setTouched] = useState(false)
  const copy = action ? COPY[action] : null
  const trimmed = text.trim()
  const error = validateText(text, copy?.label ?? 'Catatan', MAX_LENGTH)
  const displayError = touched ? error : undefined

  const close = () => {
    if (sending) return
    setText('')
    setTouched(false)
    onClose()
  }

  return (
    <Modal open={action !== null} onClose={close} labelledBy={`${id}-title`} closeOnBackdrop={!sending} className="max-w-130">
      {action && copy && (
        <form
          className="flex max-h-[85vh] flex-col"
          onSubmit={async (event) => {
            event.preventDefault()
            if (sending || error) return
            setSending(true)
            try {
              if (await onSubmit(action, trimmed)) { setText(''); setTouched(false) }
            } finally {
              setSending(false)
            }
          }}
        >
          <div className="px-7 pt-7 pb-4">
            <h2 id={`${id}-title`} className="text-xl leading-7 font-bold">
              {copy.title}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-ink-soft">
              <span className="font-bold text-ink">{ticket.id}</span> · {ticket.customer} · {ticket.subject}
            </p>
            <p className="mt-3 text-sm leading-5">{copy.description}</p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-5">
            <Field
              label={copy.label}
              htmlFor={`${id}-text`}
              error={displayError}
              extra={<span className="text-xs leading-4 text-ink-soft">(wajib)</span>}
            >
              <TextArea
                id={`${id}-text`}
                data-autofocus
                value={text}
                onChange={(event) => { setText(event.target.value); setTouched(true) }}
                onBlur={() => setTouched(true)}
                aria-invalid={Boolean(displayError)}
                placeholder={copy.placeholder}
                aria-describedby={`${id}-hint${displayError ? ` ${id}-text-error` : ''}`}
                maxLength={MAX_LENGTH}
                required
                disabled={sending}
                className="h-32"
              />
              <div id={`${id}-hint`} className="flex justify-between gap-3 text-xs leading-4 text-ink-soft">
                <span>{copy.hint}</span>
                <span className="shrink-0 tabular-nums">{text.length}/{MAX_LENGTH}</span>
              </div>
            </Field>
          </div>

          <div className="flex justify-end gap-2 border-t border-hairline px-7 pt-4 pb-7">
            <Button disabled={sending} onClick={close}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={sending || Boolean(error)}>
              {sending ? copy.sending : copy.submit}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
