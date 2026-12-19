import { useState } from 'react'
import { timeOfDay } from '../../../utilities/time'
import type { CallSession } from '../../../types'
import { Button, Card, Heading, TextArea } from '../../atoms'
import { Timeline } from '../../molecules'

/** Final agent notes plus the call timeline (last 3 events, expandable). */
export function FinalNotesCard({ call, onChange, onSave, saving = false, disabled = false, loadingTimeline = false }: { call: CallSession; onChange: (notes: string) => void; onSave: () => void; saving?: boolean; disabled?: boolean; loadingTimeline?: boolean }) {
  const [showAll, setShowAll] = useState(false)
  const events = showAll ? call.timeline : call.timeline.slice(-3)

  return (
    <Card className="gap-4" labelledBy="final-notes-title">
      <Heading id="final-notes-title">Catatan agent</Heading>
      <TextArea
        aria-labelledby="final-notes-title"
        value={call.notes}
        disabled={saving}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ringkasan akhir panggilan…"
        className="h-50"
      />
      <Button variant="outline" onClick={onSave} disabled={saving || disabled}>{saving ? 'Menyimpan…' : 'Simpan catatan'}</Button>
      <p className="-mt-2 text-xs leading-4.5 text-[#8c8c8c]">
        {saving ? 'Menyimpan catatan…' : call.notesSavedAt ? `Disimpan ${timeOfDay(call.notesSavedAt)}` : 'Belum ada catatan'}
      </p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-sm leading-5 font-bold">Timeline lengkap</p>
        {call.timeline.length > 3 && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="text-xs font-bold text-[#c2540a] hover:underline">
            {showAll ? 'Ringkas' : `Semua (${call.timeline.length})`}
          </button>
        )}
      </div>
      {loadingTimeline && call.timeline.length === 0 && <p role="status" className="text-sm text-ink-soft">Memuat timeline panggilan…</p>}
      <Timeline events={events} label="Timeline lengkap" />
    </Card>
  )
}
