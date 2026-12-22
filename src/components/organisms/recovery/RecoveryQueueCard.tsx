import { MAX_CALLBACK_ATTEMPTS } from '../../../data/supervisorSample'
import { RECOVERY_KIND_LABEL, categoryLabel } from '../../../utilities/labels'
import { RECOVERY_CATEGORY_TONE } from '../../../utilities/supervisor'
import { hourMinute } from '../../../utilities/time'
import type { RecoveryItem, RecoveryKind } from '../../../types'
import { Avatar, Button, Card, Pill, TextInput } from '../../atoms'
import { SegmentedControl } from '../../molecules'

const BASE_COLUMNS = ['Waktu', 'Penelepon', 'Kategori', 'Alasan']
const ACTION_COLUMNS = ['Percobaan', 'Ditugaskan', 'Aksi']

/**
 * Callback list for MISSED and FAILED calls. Attempts, assignee and the actions
 * show only when `onCallBack`/`onResolve` are given (no backend endpoint yet).
 */
export function RecoveryQueueCard({
  items,
  counts,
  kind,
  onKindChange,
  query,
  onQueryChange,
  onCallBack,
  onResolve,
}: {
  items: RecoveryItem[]
  counts: Record<RecoveryKind, number>
  kind: RecoveryKind
  onKindChange: (kind: RecoveryKind) => void
  query: string
  onQueryChange: (query: string) => void
  onCallBack?: (item: RecoveryItem) => void
  onResolve?: (item: RecoveryItem) => void
}) {
  const actionable = Boolean(onCallBack && onResolve)
  const COLUMNS = actionable ? [...BASE_COLUMNS, ...ACTION_COLUMNS] : BASE_COLUMNS
  return (
    <Card className="gap-5">
      <h2 className="sr-only">Antrean recovery</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Jenis panggilan"
          size="lg"
          value={kind}
          onChange={onKindChange}
          options={[
            { value: 'MISSED', label: `${RECOVERY_KIND_LABEL.MISSED} · ${counts.MISSED}` },
            { value: 'FAILED', label: `${RECOVERY_KIND_LABEL.FAILED} · ${counts.FAILED}` },
          ]}
        />
        <TextInput
          type="search"
          aria-label="Cari di antrean recovery"
          placeholder="Cari nama, nomor, kategori…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="h-10 max-w-80 basis-64"
        />
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-ink-soft">
          {query ? 'Tidak ada panggilan yang cocok.' : `Tidak ada panggilan ${RECOVERY_KIND_LABEL[kind].toLowerCase()} yang perlu ditelepon balik.`}
        </p>
      ) : (
        <div role="region" aria-label="Tabel recovery, dapat digeser ke samping" tabIndex={0} className="min-w-0 overflow-x-auto focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none">
          <table className={`w-full text-left ${actionable ? 'min-w-250' : 'min-w-160'}`}>
            <thead>
              <tr className="bg-field text-xs leading-4.5 text-ink-soft">
                {COLUMNS.map((c, i) => (
                  <th
                    key={c}
                    scope="col"
                    className={`px-4 py-2.75 font-semibold ${i === 0 ? 'rounded-l-xl' : ''} ${i === COLUMNS.length - 1 ? 'rounded-r-xl' : ''}`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const exhausted = item.attempts >= MAX_CALLBACK_ATTEMPTS
                return (
                  <tr key={item.id} className="border-b border-[#efefef] last:border-0">
                    <td className="px-4 py-5 text-sm tabular-nums">{hourMinute(item.at)}</td>
                    <td className="px-4 py-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={item.initials} size="sm" tone={item.mode === 'GUEST' ? 'purple' : 'mint'} />
                        <div>
                          <p className="text-sm leading-5 font-semibold">{item.caller}</p>
                          <p className="text-xs leading-4.5 text-ink-soft">
                            {item.mode === 'GUEST' ? item.reference : `Login · ${item.reference}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-5">
                      <Pill tone={RECOVERY_CATEGORY_TONE[item.category]}>{categoryLabel(item.category)}</Pill>
                    </td>
                    <td className="px-4 py-5 text-sm">{item.reason}</td>
                    {actionable && (
                      <>
                        <td className="px-4 py-5 text-sm tabular-nums">
                          {item.attempts}/{MAX_CALLBACK_ATTEMPTS}
                        </td>
                        <td className={`px-4 py-5 text-sm ${item.assignee ? 'font-medium' : 'text-ink-soft'}`}>
                          {item.assignee ?? 'Belum'}
                        </td>
                        <td className="px-4 py-5">
                          <div className="flex gap-2">
                            <Button variant="primary" size="sm" disabled={exhausted} onClick={() => onCallBack?.(item)}>
                              {exhausted ? 'Batas percobaan' : 'Telepon balik'}
                              <span className="sr-only"> {item.caller}</span>
                            </Button>
                            <Button size="sm" onClick={() => onResolve?.(item)}>
                              Selesai
                              <span className="sr-only"> untuk {item.caller}</span>
                            </Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {actionable && (
        <p className="rounded-2xl bg-[#f4f8cf] px-5 py-5 text-[13px] leading-5 font-medium">
          Nasabah yang login menerima notifikasi push “CS akan menghubungi Anda”. Tamu ditelepon ke nomor callback (guest_phone) jika diisi.
        </p>
      )}
    </Card>
  )
}
