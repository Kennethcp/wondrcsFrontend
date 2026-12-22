import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import { callDurationLabel } from '../../../utilities/agentHistory'
import { hourMinute } from '../../../utilities/time'
import { CALL_OUTCOME, CATEGORY_TONE, MODE_TONE } from '../../../utilities/tones'
import type { CallRecord } from '../../../types'
import { Button, Pill, type PillTone } from '../../atoms'

const VERIFICATION: Record<CallRecord['verification'], { label: string; tone: PillTone }> = {
  AUTHENTICATED: { label: 'Login wondr', tone: 'teal' },
  VERIFIED: { label: 'Terverifikasi', tone: 'mint' },
  FAILED: { label: 'Gagal 3×', tone: 'red' },
  UNVERIFIED: { label: 'Belum', tone: 'soft' },
}

const COLUMNS = ['Waktu', 'Penelepon', 'Mode', 'Kategori', 'Verifikasi', 'Hasil']

export type CallGroup = { label: string; items: CallRecord[] }

/** Calls grouped by day ("Hari ini", "Kemarin", …). */
export function CallHistoryTable({ groups, onOpen, showAgent = false, partial = false }: { groups: CallGroup[]; onOpen: (id: string) => void; showAgent?: boolean; partial?: boolean }) {
  if (groups.length === 0) {
    return <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-ink-soft">{partial ? 'Belum ada panggilan yang cocok pada data yang sudah dimuat.' : 'Tidak ada panggilan yang cocok.'}</p>
  }
  return (
    <div role="region" aria-label="Tabel riwayat panggilan, dapat digeser ke samping" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto rounded-lg focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
      <table className={`w-full ${showAgent ? 'min-w-280' : 'min-w-240'} border-separate border-spacing-y-2 text-left`}>
        <thead>
          <tr className="text-xs leading-4 text-ink-soft">
            {(showAgent ? ['Waktu', 'Penelepon', 'Agent CS', ...COLUMNS.slice(2)] : COLUMNS).map((c) => (
              <th key={c} scope="col" className="px-4 pb-1 font-medium">
                {c}
              </th>
            ))}
            <th scope="col" className="px-4 pb-1 text-right font-medium">
              Durasi
            </th>
            <th scope="col" className="px-4 pb-1 font-medium">Detail</th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.label}>
            <tr>
              <th scope="rowgroup" colSpan={showAgent ? 9 : 8} className="px-1 pt-3 pb-1 text-[13px] leading-4.5 font-bold">
                {group.label}
              </th>
            </tr>
            {group.items.map((c) => (
              <CallHistoryRow key={c.id} call={c} showAgent={showAgent} onOpen={() => onOpen(c.id)} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

function CallHistoryRow({ call: c, onOpen, showAgent }: { call: CallRecord; onOpen: () => void; showAgent: boolean }) {
  const v = VERIFICATION[c.verification]
  const outcome = CALL_OUTCOME[c.outcome]
  const issueBorder = showAgent && c.outcome === 'MISSED' ? 'border-l-4 border-[#b8541a]' : showAgent && c.outcome === 'FAILED' ? 'border-l-4 border-[#e5484d]' : ''
  return (
    <tr onClick={onOpen} className="cursor-pointer bg-surface text-sm transition hover:bg-[#fff1e6] focus-within:bg-[#fff1e6]">
      <td className={`rounded-l-2xl px-4 py-3 text-xs font-medium text-ink-soft tabular-nums ${issueBorder}`}>{hourMinute(c.at)}</td>
      <td className="max-w-64 px-4 py-3">
        <p className="truncate leading-5 font-bold">{c.name}</p>
        <p title="Call UUID" className="font-mono text-[11px] leading-4 break-all text-ink-soft">{c.id}</p>
        <p className="truncate text-xs leading-4 text-ink-soft">
          {c.detail}
          {c.blockRef ? ` · ${c.blockRef}` : ''}
        </p>
      </td>
      {showAgent && <td className="px-4 py-3 font-medium">{c.agent?.name ?? 'Belum ditugaskan'}</td>}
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
        <Pill tone={outcome.tone} dot>{showAgent && c.outcome === 'FAILED' ? 'Gagal tersambung' : outcome.label}</Pill>
      </td>
      <td className="px-4 py-3 text-right font-bold tabular-nums">
        {callDurationLabel(c)}
      </td>
      <td className="rounded-r-2xl px-4 py-3">
        <Button size="sm" aria-label={`Lihat detail panggilan ${c.id}`} onClick={(event) => { event.stopPropagation(); onOpen() }}>
          Lihat detail
        </Button>
      </td>
    </tr>
  )
}
