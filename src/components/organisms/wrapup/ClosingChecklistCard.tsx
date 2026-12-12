import type { CallSession } from '../../../types'
import { Button, Card, Heading } from '../../atoms'
import { ChecklistItem } from '../../molecules'

export function ClosingChecklistCard({ call, onFinish }: { call: CallSession; onFinish: () => void }) {
  const checklist: { label: string; done: boolean }[] = [
    { label: 'Catatan tersimpan', done: Boolean(call.notes && call.notesSavedAt) },
    { label: 'Kartu aksi terkirim', done: call.actionCardPushed },
    { label: 'Mini-Ticket dibuat', done: call.ticketIds.length > 0 },
    { label: 'Survei CSAT terkirim', done: true },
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
      <Button variant="outline" className="mt-2 h-11 w-full" onClick={onFinish}>
        Kembali AVAILABLE sekarang
      </Button>
    </Card>
  )
}
