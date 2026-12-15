import { RECOVERY_CATEGORY_TONE } from '../../../lib/supervisor'
import { hourMinute } from '../../../lib/time'
import type { RecoveryItem, RecoveryKind } from '../../../types'
import { Avatar, Card, Pill, TextInput } from '../../atoms'
import { SegmentedControl } from '../../molecules'

const COLUMNS = ['Waktu', 'Penelepon', 'Kategori', 'Alasan']

/** Today's MISSED and FAILED calls without a follow-up ticket (GET /api/dashboard/callbacks). */
export function RecoveryQueueCard({
  items,
  counts,
  kind,
  onKindChange,
  query,
  onQueryChange,
}: {
  items: RecoveryItem[]
  counts: Record<RecoveryKind, number>
  kind: RecoveryKind
  onKindChange: (kind: RecoveryKind) => void
  query: string
  onQueryChange: (query: string) => void
}) {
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
            { value: 'MISSED', label: `MISSED · ${counts.MISSED}` },
            { value: 'FAILED', label: `FAILED · ${counts.FAILED}` },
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
          {query ? 'Tidak ada panggilan yang cocok.' : `Tidak ada panggilan ${kind} yang perlu ditelepon balik.`}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-160 text-left">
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
              {items.map((item) => (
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
                    <Pill tone={RECOVERY_CATEGORY_TONE[item.category]}>{item.category}</Pill>
                  </td>
                  <td className="px-4 py-5 text-sm">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
