import { useState, type FormEvent } from 'react'
import { MAX_TICKET_TEXT, validateText } from '../../../utilities/validation'
import type { TicketNote } from '../../../types'
import { Button, Heading, TextArea } from '../../atoms'
import { SegmentedControl } from '../../molecules'

type Visibility = TicketNote['visibility']

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Publik' },
  { value: 'internal', label: 'Internal' },
] as const

export function TicketNoteForm({
  titleId,
  disabled,
  onAdd,
  sending = false,
}: {
  titleId: string
  disabled: boolean
  onAdd: (text: string, visibility: Visibility) => Promise<boolean>
  sending?: boolean
}) {
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)
  const error = validateText(note, 'Catatan', MAX_TICKET_TEXT)
  const displayError = touched ? error : undefined
  const [visibility, setVisibility] = useState<Visibility>('public')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (error || sending || disabled) return
    if (await onAdd(note.trim(), visibility)) { setNote(''); setTouched(false) }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" aria-labelledby={titleId}>
      <Heading as="h3" id={titleId}>
        Tambah catatan
      </Heading>
      <SegmentedControl options={VISIBILITY_OPTIONS} value={visibility} onChange={setVisibility} label="Visibilitas catatan" tone="white" disabled={disabled || sending} />
      <TextArea
        aria-label="Isi catatan"
        value={note}
        onChange={(e) => { setNote(e.target.value); setTouched(true) }}
        onBlur={() => setTouched(true)}
        maxLength={MAX_TICKET_TEXT}
        aria-invalid={Boolean(displayError)}
        aria-describedby={`${titleId}-hint`}
        placeholder={visibility === 'public' ? 'Update progres untuk nasabah…' : 'Catatan investigasi untuk staf…'}
        className="h-28"
        disabled={disabled || sending}
      />
      <p id={`${titleId}-hint`} className="flex justify-between gap-2 text-xs text-ink-soft" aria-live="polite"><span className={displayError ? 'text-danger-soft' : ''}>{displayError ?? 'Catatan untuk tindak lanjut tiket.'}</span><span>{note.length}/{MAX_TICKET_TEXT}</span></p>
      <Button type="submit" variant="dark" disabled={Boolean(error) || disabled || sending} className="self-end">
        {sending ? 'Menyimpan catatan…' : 'Tambah catatan'}
      </Button>
    </form>
  )
}
