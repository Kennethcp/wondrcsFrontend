import { useId } from 'react'
import { categoryLabel, verificationLabel } from '../../../utilities/labels'
import { formatClock, hourMinute } from '../../../utilities/time'
import { dayMonth } from '../../../utilities/date'
import type { QaRecording } from '../../../types'
import { Button, Card, Pill } from '../../atoms'

/** Recordings of the selected days, newest first (GET /api/recordings); a row opens it in the player. */
export function RecordingListCard({
  recordings,
  selectedId,
  onSelect,
  caption,
  page,
  totalPages,
  loading,
  onPageChange,
}: {
  recordings: QaRecording[]
  selectedId: string | null
  onSelect: (id: string) => void
  caption: string
  page: number
  totalPages: number
  loading: boolean
  onPageChange: (page: number) => void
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
        <ul
          aria-busy={loading}
          aria-label="Daftar pilihan rekaman"
          tabIndex={0}
          className={`flex max-h-80 flex-col gap-2 overflow-y-auto overscroll-y-contain p-1 transition-opacity xl:max-h-none xl:overflow-visible ${loading ? 'pointer-events-none opacity-50' : ''}`}
        >
          {recordings.map((r) => {
            const selected = r.id === selectedId
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={loading}
                  onClick={() => onSelect(r.id)}
                  className={`flex w-full flex-col gap-1 rounded-2xl px-4 py-3 text-left transition focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none ${
                    selected ? 'bg-[#fff1e6] ring-2 ring-orange' : 'bg-surface hover:bg-[#efefef]'
                  }`}
                >
                  <span className="flex max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm leading-5 font-semibold">{r.agent}</span>
                    <span title="Call UUID" className="font-mono text-[11px] leading-4 break-all text-ink-soft">{r.id}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <Pill tone="soft">{categoryLabel(r.category)}</Pill>
                    <span className="tabular-nums">{formatClock(r.durationSeconds)}</span>
                    <span>· {verificationLabel(r.verification)}</span>
                    <span className="ml-auto tabular-nums">{dayMonth(r.at)} {hourMinute(r.at)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <nav aria-label="Pagination rekaman" className="flex flex-wrap items-center justify-center gap-2 border-t border-hairline pt-4">
        <Button size="sm" disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}>
          Sebelumnya
        </Button>
        <span className="text-sm text-ink-soft tabular-nums" aria-label={`Halaman ${page} dari ${totalPages}`}>
          {page} / {totalPages}
        </span>
        <Button size="sm" disabled={loading || page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Berikutnya
        </Button>
      </nav>
    </Card>
  )
}
