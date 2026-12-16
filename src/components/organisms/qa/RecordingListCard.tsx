import { useId } from 'react'
import { categoryLabel, verificationLabel } from '../../../lib/labels'
import { dayMonth, formatClock, hourMinute } from '../../../lib/time'
import type { QaRecording } from '../../../types'
import { Card, Pill } from '../../atoms'

/** Recordings of the selected days, newest first (GET /api/recordings); a row opens it in the player. */
export function RecordingListCard({
  recordings,
  selectedId,
  onSelect,
  caption,
}: {
  recordings: QaRecording[]
  selectedId: string | null
  onSelect: (id: string) => void
  caption: string
}) {
  const id = useId()
  return (
    <Card labelledBy={id} className="gap-4">
      <div>
        <h2 id={id} className="text-lg leading-6 font-bold">
          Daftar rekaman
        </h2>
        <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">{caption}</p>
      </div>
      {recordings.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-ink-soft">
          Belum ada rekaman. Panggilan hanya direkam bila nasabah menekan tombol 1.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {recordings.map((r) => {
            const selected = r.id === selectedId
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(r.id)}
                  className={`flex w-full flex-col gap-1 rounded-2xl px-4 py-3 text-left transition focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none ${
                    selected ? 'bg-[#fff1e6] ring-2 ring-orange' : 'bg-surface hover:bg-[#efefef]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm leading-5 font-semibold">{r.agent}</span>
                    <span className="text-xs text-ink-soft tabular-nums">
                      {dayMonth(r.at)} {hourMinute(r.at)}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <Pill tone="soft">{categoryLabel(r.category)}</Pill>
                    <span className="tabular-nums">{formatClock(r.durationSeconds)}</span>
                    <span>· {verificationLabel(r.verification)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
