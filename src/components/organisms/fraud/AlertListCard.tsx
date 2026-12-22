import { useId } from 'react'
import { teamAgent } from '../../../data/supervisorSample'
import { ALERT_TYPE_LABEL } from '../../../utilities/labels'
import { ALERT_STATUS, ALERT_TYPE_TONE } from '../../../utilities/supervisor'
import { hourMinute } from '../../../utilities/time'
import type { WatchAlert, WatchAlertType } from '../../../types'
import { Button, Card, Pill } from '../../atoms'
import { ChipGroup } from '../../molecules'

export type AlertFilter = WatchAlertType | 'all'

const FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'FRAUD_REPORTED', label: ALERT_TYPE_LABEL.FRAUD_REPORTED },
  { value: 'VERIFICATION_FAILED', label: ALERT_TYPE_LABEL.VERIFICATION_FAILED },
] as const

const COLUMNS = ['Waktu', 'Jenis', 'Penelepon', 'Agent', 'Status']

/** Latest security alerts with a type filter; "Detail" selects one. */
export function AlertListCard({
  alerts,
  filter,
  onFilterChange,
  selectedId,
  onSelect,
}: {
  alerts: WatchAlert[]
  filter: AlertFilter
  onFilterChange: (filter: AlertFilter) => void
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const id = useId()
  return (
    <Card labelledBy={id} className="gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="text-lg leading-6 font-bold">
          Alert terbaru
        </h2>
        <ChipGroup options={FILTERS} value={filter} onChange={onFilterChange} label="Filter jenis alert" size="sm" />
      </div>
      {alerts.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-ink-soft">Tidak ada alert untuk filter ini.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-170 text-left">
            <thead>
              <tr className="bg-field text-xs leading-4.5 text-ink-soft">
                {COLUMNS.map((c, i) => (
                  <th key={c} scope="col" className={`px-4 py-2.75 font-semibold ${i === 0 ? 'rounded-l-xl' : ''}`}>
                    {c}
                  </th>
                ))}
                <th scope="col" className="rounded-r-xl px-4 py-2.75">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => {
                const selected = a.id === selectedId
                const status = ALERT_STATUS[a.status]
                return (
                  <tr key={a.id} className={`border-b border-[#efefef] last:border-0 ${selected ? 'bg-[#fffaf5]' : ''}`}>
                    <td className="px-4 py-4 text-sm tabular-nums">{hourMinute(a.at)}</td>
                    <td className="px-4 py-4">
                      <Pill tone={ALERT_TYPE_TONE[a.type]}>{ALERT_TYPE_LABEL[a.type]}</Pill>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm leading-5 font-semibold">{a.caller}</p>
                      <p className="text-xs leading-4.5 text-ink-soft">
                        {a.mode === 'GUEST' ? 'Tamu' : 'Login'} · {a.reference}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-sm">{teamAgent(a.agentId).name}</td>
                    <td className="px-4 py-4">
                      <Pill tone={status.tone}>{status.label}</Pill>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Button size="sm" variant={selected ? 'dark' : 'outline'} aria-pressed={selected} onClick={() => onSelect(a.id)}>
                        Detail
                        <span className="sr-only">
                          {' '}
                          alert {a.caller} {hourMinute(a.at)}
                        </span>
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
