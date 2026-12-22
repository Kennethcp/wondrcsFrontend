import type { CallSession } from '../../../types'
import { Button, Card, Heading } from '../../atoms'
import { ChecklistItem } from '../../molecules'

export function ClosingChecklistCard({ call, onFinish, pending = false, disabled = false }: { call: CallSession; onFinish: () => void; pending?: boolean; disabled?: boolean }) {
  const checklist: { label: string; done: boolean }[] = [
    { label: 'Catatan tersimpan', done: Boolean(call.notes && call.notesSavedAt) },
    { label: 'Mini-Ticket dibuat', done: call.ticketIds.length > 0 },
  ]

  return (
    <Card className="gap-5" labelledBy="checklist-title">
      <Heading id="checklist-title">Checklist penutupan</Heading>
      <ul className="flex flex-col gap-7">
        {checklist.map((item) => (
          <ChecklistItem key={item.label} state={item.done ? 'done' : 'todo'} muted={!item.done} srStatus>
            {item.label}
          </ChecklistItem>
        ))}
      </ul>
      <Button variant="outline" className="mt-2 min-h-11 w-full px-3 whitespace-normal" onClick={onFinish} disabled={pending || disabled}>
        {pending ? 'Memproses…' : 'Kembali AVAILABLE sekarang'}
      </Button>
    </Card>
  )
}
