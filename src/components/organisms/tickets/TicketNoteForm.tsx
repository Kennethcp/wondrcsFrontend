import { useState, type FormEvent } from 'react'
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
  const [visibility, setVisibility] = useState<Visibility>('public')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!note.trim() || sending || disabled) return
    if (await onAdd(note.trim(), visibility)) setNote('')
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
        onChange={(e) => setNote(e.target.value)}
        placeholder={visibility === 'public' ? 'Update progres untuk nasabah…' : 'Catatan investigasi untuk staf…'}
        className="h-28"
        disabled={disabled || sending}
      />
      <Button type="submit" variant="dark" disabled={!note.trim() || disabled || sending} className="self-end">
        {sending ? 'Menyimpan catatan…' : 'Tambah catatan'}
      </Button>
    </form>
  )
}
