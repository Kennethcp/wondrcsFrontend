import { timeOfDay } from '../../../utilities/time'
import type { CallSession } from '../../../types'
import { Button, Card, Heading, TextArea } from '../../atoms'

export function NotesCard({
  call,
  onChange,
  onSave,
  onCreateTicket,
  canCreateTicket,
  className = '',
  saving = false,
  disabled = false,
}: {
  call: CallSession
  onChange: (notes: string) => void
  onSave: () => void
  onCreateTicket: () => void
  canCreateTicket: boolean
  className?: string
  saving?: boolean
  disabled?: boolean
}) {
  return (
    <Card className={`gap-3 pt-5 ${className}`} labelledBy="notes-title">
      <Heading id="notes-title">Catatan agent</Heading>
      <TextArea
        aria-labelledby="notes-title"
        value={call.notes}
        disabled={saving}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tulis ringkasan keluhan, tindakan, dan janji tindak lanjut…"
        className="min-h-40 flex-1 leading-5.25"
      />
      <p className="text-xs leading-4.5 text-[#8c8c8c]" aria-live="polite">
        {saving ? 'Menyimpan catatan…' : call.notesSavedAt ? `Disimpan ${timeOfDay(call.notesSavedAt)}` : 'Belum ada catatan'}
      </p>

      <div className="mt-3 flex flex-col gap-2">
        <p className="text-sm leading-5 font-bold">Tindak lanjut</p>
        <p className="text-[13px] leading-4.75 text-ink-soft">
          {canCreateTicket
            ? 'Masalah belum selesai di panggilan? Buat Mini-Ticket agar nasabah bisa memantau progresnya.'
            : 'Mini-Ticket untuk tamu terbuka setelah verifikasi berhasil.'}
        </p>
        <Button variant="primary" size="lg" onClick={onCreateTicket} disabled={!canCreateTicket || disabled} className="mt-1 h-12 text-[15px]">
          Buat Mini-Ticket
        </Button>
        <Button variant="outline" onClick={onSave} disabled={!call.notes || saving || disabled}>
          {saving ? 'Menyimpan…' : 'Simpan catatan'}
        </Button>
      </div>
    </Card>
  )
}
