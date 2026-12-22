import { useWorkspaceSearch } from '../../../hooks/useWorkspaceSearch'
import { useId } from 'react'
import { FLOOR_STATUS_LABEL } from '../../../utilities/labels'
import { FLOOR_STATUS, FLOOR_STATUSES, type FloorView } from '../../../utilities/supervisor'
import { formatClock } from '../../../utilities/time'
import type { FloorStatus } from '../../../types'
import { Card, Dot } from '../../atoms'
import { AgentStatusCard, ChipGroup, type ChipOption } from '../../molecules'

type StatusFilter = FloorStatus | 'all'

/** Live status of every agent on the shift, filterable by status, with a force-offline control. */
export function AgentStatusGrid({ views, onForceOffline }: { views: FloorView[]; onForceOffline: (agentId: string) => void }) {
  const id = useId()
  const url = useWorkspaceSearch()
  const filter = url.option<StatusFilter>('status', ['all', ...FLOOR_STATUSES], 'all')
  const setFilter = (status: StatusFilter) => url.update({ status })
  const visible = filter === 'all' ? views : views.filter((v) => v.status === filter)

  const options: ChipOption<StatusFilter>[] = [
    { value: 'all', label: 'Semua', count: views.length },
    ...FLOOR_STATUSES.map((status) => ({
      value: status,
      label: (
        <>
          <Dot color={FLOOR_STATUS[status].dot} />
          {FLOOR_STATUS_LABEL[status]}
        </>
      ),
      count: views.filter((v) => v.status === status).length,
    })),
  ]

  return (
    <Card labelledBy={id} className="gap-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id={id} className="text-lg leading-6 font-bold">
          Status agent
        </h2>
        <ChipGroup options={options} value={filter} onChange={setFilter} label="Filter status agent" size="sm" />
        <p className="ml-auto text-[13px] leading-5 text-ink-soft">
          Tekan “Paksa offline” pada kartu agent untuk mengeluarkannya dari routing
        </p>
      </div>
      {visible.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-ink-soft">
          {filter === 'all' ? 'Belum ada agent di shift ini.' : `Tidak ada agent dengan status ${FLOOR_STATUS_LABEL[filter].toLowerCase()}.`}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(200px,100%),1fr))] gap-4">
          {visible.map((v) => (
            <AgentStatusCard
              key={v.agent.id}
              name={v.agent.name}
              id={v.agent.code ?? v.agent.id}
              initials={v.agent.initials}
              status={v.status}
              statusTone={FLOOR_STATUS[v.status].tone}
              statusDot={FLOOR_STATUS[v.status].dot}
              avatarTone={FLOOR_STATUS[v.status].avatar}
              timer={v.seconds === null ? null : formatClock(v.seconds)}
              activity={v.activity}
              longCall={v.longCall}
              onForceOffline={() => onForceOffline(v.agent.id)}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}
