import { useId, useState, type FormEvent } from 'react'
import type { NewTicket } from '../../../hooks/useAgentConsole'
import type { TicketCategory } from '../../../types'
import { Button, Heading, Pill, TextArea, TextInput } from '../../atoms'
import { ChipGroup, Drawer, Field, type ChipOption } from '../../molecules'

// Design: "Drawer Mini-Ticket" of "Agent – Wrap-Up & Mini-Ticket".

const CATEGORY_OPTIONS = (
  ['LOGIN_ISSUE', 'CARD_REPLACEMENT', 'FRAUD_INVESTIGATION', 'TRANSACTION_DISPUTE', 'GENERAL'] as const
).map((c): ChipOption<TicketCategory> => ({ value: c, label: c }))

export type MiniTicketDefaults = { category: TicketCategory; subject: string }

type MiniTicketFormProps = {
  callUuid: string
  defaults: MiniTicketDefaults
  /** Resolves once the backend answered; the form stays disabled until then. */
  onSubmit: (ticket: NewTicket) => unknown
  onCancel: () => void
  /** Heading id for the surrounding dialog/region. */
  titleId: string
}

export function MiniTicketForm({ callUuid, defaults, onSubmit, onCancel, titleId }: MiniTicketFormProps) {
  const id = useId()
  const [category, setCategory] = useState<TicketCategory>(defaults.category)
  const [subject, setSubject] = useState(defaults.subject)
  const [publicNote, setPublicNote] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending) return
    if (!subject.trim()) {
      setError('Subjek wajib diisi.')
      return
    }
    if (subject.trim().length > 150 || publicNote.trim().length > 1000 || internalNote.trim().length > 1000) {
      setError('Subjek maks. 150 karakter, catatan maks. 1000 karakter.')
      return
    }
    setPending(true)
    try {
      await onSubmit({ category, subject, publicNote, internalNote })
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Heading id={titleId} size="xl">
            Buat Mini-Ticket
          </Heading>
          <p className="mt-1 text-sm leading-5 text-ink-soft">Nasabah bisa memantau tiket ini di aplikasi wondr.</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup"
          className="-mt-1 grid size-9 shrink-0 place-items-center rounded-full text-[26px] leading-none text-ink-soft transition hover:bg-black/5"
        >
          ×
        </button>
      </div>

      <div className="mt-5.5 flex flex-col gap-4.5">
        <Field label="Call UUID" htmlFor={`${id}-uuid`}>
          <TextInput id={`${id}-uuid`} value={callUuid} readOnly className="font-mono text-[13px]" />
        </Field>

        <div>
          <p id={`${id}-category`} className="text-[13px] leading-4.5 font-medium">
            Kategori
          </p>
          <ChipGroup
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={setCategory}
            label="Kategori"
            size="sm"
            className="mt-2"
          />
        </div>

        <Field label="Subjek" htmlFor={`${id}-subject`} error={error ?? undefined}>
          <TextInput
            id={`${id}-subject`}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value)
              if (error) setError(null)
            }}
            placeholder="Ringkas masalah yang ditindaklanjuti"
            aria-invalid={Boolean(error)}
          />
        </Field>

        <Field label="Catatan publik" htmlFor={`${id}-public`} extra={<Pill tone="mint">Terlihat nasabah</Pill>}>
          <TextArea
            id={`${id}-public`}
            value={publicNote}
            onChange={(e) => setPublicNote(e.target.value)}
            placeholder="Update progres yang tampil di aplikasi wondr"
            className="h-24"
          />
        </Field>

        <Field label="Catatan internal" htmlFor={`${id}-internal`} extra={<Pill tone="purple">Hanya staf</Pill>}>
          <TextArea
            id={`${id}-internal`}
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            placeholder="Catatan investigasi untuk tim internal"
            className="h-24"
          />
        </Field>

        <p className="text-[13px] leading-4.5 font-medium text-ink-soft">
          Status awal: CREATED &nbsp;→&nbsp; tampil di aplikasi sebagai “Dibuat”
        </p>
      </div>

      <div className="mt-auto grid grid-cols-[160px_1fr] gap-4 pt-8">
        <Button variant="outline" size="lg" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={pending}>
          {pending ? 'Menyimpan…' : 'Buat tiket'}
        </Button>
      </div>
    </form>
  )
}

/** Right-hand drawer below the console header, used during an active call. */
export function MiniTicketDrawer({
  open,
  ...formProps
}: Omit<MiniTicketFormProps, 'titleId'> & { open: boolean }) {
  return (
    <Drawer open={open} onClose={formProps.onCancel} labelledBy="mini-ticket-title">
      <MiniTicketForm titleId="mini-ticket-title" {...formProps} />
    </Drawer>
  )
}
