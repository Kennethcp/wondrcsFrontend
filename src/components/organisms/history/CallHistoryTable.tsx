import { CALLER_MODE_LABEL, categoryLabel } from '../../../lib/labels'
import { formatClock, hourMinute } from '../../../lib/time'
import { CATEGORY_TONE, MODE_TONE } from '../../../lib/tones'
import type { CallRecord } from '../../../types'
import { Pill, type PillTone } from '../../atoms'

const VERIFICATION: Record<CallRecord['verification'], { label: string; tone: PillTone }> = {
  AUTHENTICATED: { label: 'Login wondr', tone: 'teal' },
  VERIFIED: { label: 'Terverifikasi', tone: 'mint' },
  FAILED: { label: 'Gagal 3×', tone: 'red' },
  UNVERIFIED: { label: 'Belum', tone: 'soft' },
}

const COLUMNS = ['Waktu', 'Penelepon', 'Mode', 'Kategori', 'Verifikasi', 'Hasil']

export type CallGroup = { label: string; items: CallRecord[] }

/** Calls grouped by day ("Hari ini", "Kemarin", …). */
export function CallHistoryTable({ groups }: { groups: CallGroup[] }) {
  if (groups.length === 0) {
    return <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-ink-soft">Tidak ada panggilan yang cocok.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-215 border-separate border-spacing-y-2 text-left">
        <thead>
          <tr className="text-xs leading-4 text-ink-soft">
            {COLUMNS.map((c) => (
              <th key={c} scope="col" className="px-4 pb-1 font-medium">
                {c}
              </th>
            ))}
            <th scope="col" className="px-4 pb-1 text-right font-medium">
              Durasi
            </th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.label}>
            <tr>
              <th scope="rowgroup" colSpan={7} className="px-1 pt-3 pb-1 text-[13px] leading-4.5 font-bold">
                {group.label}
              </th>
            </tr>
            {group.items.map((c) => (
              <CallHistoryRow key={c.id} call={c} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

function CallHistoryRow({ call: c }: { call: CallRecord }) {
  const v = VERIFICATION[c.verification]
  return (
    <tr className="bg-surface text-sm">
      <td className="rounded-l-2xl px-4 py-3 text-xs font-medium text-ink-soft tabular-nums">{hourMinute(c.at)}</td>
      <td className="max-w-64 px-4 py-3">
        <p className="truncate leading-5 font-bold">{c.name}</p>
        <p className="truncate text-xs leading-4 text-ink-soft">
          {c.detail}
          {c.blockRef ? ` · ${c.blockRef}` : ''}
        </p>
      </td>
      <td className="px-4 py-3">
        <Pill tone={MODE_TONE[c.mode]}>{CALLER_MODE_LABEL[c.mode]}</Pill>
      </td>
      <td className="px-4 py-3">
        <Pill tone={CATEGORY_TONE[c.category]}>{categoryLabel(c.category)}</Pill>
      </td>
      <td className="px-4 py-3">
        <Pill tone={v.tone}>{v.label}</Pill>
      </td>
      <td className="px-4 py-3">
        {c.outcome === 'COMPLETED' ? (
          <Pill tone="mint" dot>
            Selesai
          </Pill>
        ) : (
          <Pill tone="red" dot>
            Terlewat
          </Pill>
        )}
      </td>
      <td className="rounded-r-2xl px-4 py-3 text-right font-bold tabular-nums">
        {c.outcome === 'MISSED' ? '—' : formatClock(c.durationSeconds)}
      </td>
    </tr>
  )
}
