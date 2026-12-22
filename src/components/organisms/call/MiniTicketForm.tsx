import { useId, useState, type FormEvent } from 'react'
import type { NewTicket } from '../../../hooks/useAgentConsole'
import { MAX_TICKET_SUBJECT, MAX_TICKET_TEXT, validateText } from '../../../utilities/validation'
import { TICKET_CATEGORY_LABEL } from '../../../utilities/labels'
import type { TicketCategory } from '../../../types'
import { Button, Heading, Pill, TextArea, TextInput } from '../../atoms'
import { ChipGroup, Drawer, Field, type ChipOption } from '../../molecules'

// Design: "Drawer Mini-Ticket" of "Agent – Wrap-Up & Mini-Ticket".

const CATEGORY_OPTIONS = (
  ['LOGIN_ISSUE', 'CARD_REPLACEMENT', 'FRAUD_INVESTIGATION', 'TRANSACTION_DISPUTE', 'GENERAL'] as const
).map((c): ChipOption<TicketCategory> => ({ value: c, label: TICKET_CATEGORY_LABEL[c] }))

export type MiniTicketDefaults = { category: TicketCategory; subject: string }

type MiniTicketFormProps = {
  callUuid: string
  defaults: MiniTicketDefaults
  onSubmit: (ticket: NewTicket) => void
  onCancel: () => void
  pending?: boolean
  disabled?: boolean
  /** Heading id for the surrounding dialog/region. */
  titleId: string
}

export function MiniTicketForm({ callUuid, defaults, onSubmit, onCancel, titleId, pending = false, disabled = false }: MiniTicketFormProps) {
  const id = useId()
  const [category, setCategory] = useState<TicketCategory>(defaults.category)
  const [subject, setSubject] = useState(defaults.subject)
  const [publicNote, setPublicNote] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [subjectTouched, setSubjectTouched] = useState(false)
  const subjectError = validateText(subject, 'Subjek', MAX_TICKET_SUBJECT)
  const publicError = validateText(publicNote, 'Catatan publik', MAX_TICKET_TEXT, false)
  const internalError = validateText(internalNote, 'Catatan internal', MAX_TICKET_TEXT, false)
  const invalid = Boolean(subjectError || publicError || internalError)
  const error = subjectTouched || subject.length > MAX_TICKET_SUBJECT ? subjectError : undefined

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending || disabled || invalid) return
    onSubmit({ category, subject, publicNote, internalNote })
  }

  return (
    <form onSubmit={submit} noValidate className="flex h-full flex-col" aria-busy={pending}>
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
          disabled={pending}
          aria-label="Tutup"
          className="-mt-1 grid size-9 shrink-0 place-items-center rounded-full text-[26px] leading-none text-ink-soft transition hover:bg-black/5"
        >
          ×
        </button>
      </div>

      <fieldset className="mt-5.5 flex flex-col gap-4.5" disabled={pending || disabled}>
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
              setSubjectTouched(true)
            }}
            onBlur={() => setSubjectTouched(true)}
            maxLength={MAX_TICKET_SUBJECT}
            aria-describedby={error ? `${id}-subject-error` : undefined}
            placeholder="Ringkas masalah yang ditindaklanjuti"
            aria-invalid={Boolean(error)}
          />
        </Field>

        <Field label="Catatan publik" htmlFor={`${id}-public`} error={publicError} extra={<Pill tone="mint">Terlihat nasabah</Pill>}>
          <TextArea
            id={`${id}-public`}
            value={publicNote}
            onChange={(e) => setPublicNote(e.target.value)}
            maxLength={MAX_TICKET_TEXT}
            aria-invalid={Boolean(publicError)}
            aria-describedby={publicError ? `${id}-public-error` : undefined}
            placeholder="Update progres yang tampil di aplikasi wondr"
            className="h-24"
          />
        </Field>

        <Field label="Catatan internal" htmlFor={`${id}-internal`} error={internalError} extra={<Pill tone="purple">Hanya staf</Pill>}>
          <TextArea
            id={`${id}-internal`}
            value={internalNote}
            onChange={(e) => setInternalNote(e.target.value)}
            maxLength={MAX_TICKET_TEXT}
            aria-invalid={Boolean(internalError)}
            aria-describedby={internalError ? `${id}-internal-error` : undefined}
            placeholder="Catatan investigasi untuk tim internal"
            className="h-24"
          />
        </Field>

        <p className="text-[13px] leading-4.5 font-medium text-ink-soft">
          Status awal: CREATED &nbsp;→&nbsp; tampil di aplikasi sebagai “Dibuat”
        </p>
      </fieldset>

      <div className="mt-auto grid grid-cols-2 gap-2 pt-6 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)] sm:gap-4 sm:pt-8">
        <Button variant="outline" size="lg" onClick={onCancel} disabled={pending} className="min-w-0 px-3 whitespace-normal">
          Batal
        </Button>
        <Button type="submit" variant="primary" size="lg" disabled={pending || disabled || invalid} className="min-w-0 px-3 whitespace-normal">
          {pending ? 'Membuat tiket…' : 'Buat tiket'}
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
    <Drawer open={open} onClose={() => { if (!formProps.pending) formProps.onCancel() }} labelledBy="mini-ticket-title">
      <MiniTicketForm titleId="mini-ticket-title" {...formProps} />
    </Drawer>
  )
}
