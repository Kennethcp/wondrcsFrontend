import { useId } from 'react'
import { FLOOR_STATUS, FLOOR_STATUSES, type FloorView } from '../../../lib/supervisor'
import { formatClock } from '../../../lib/time'
import { Card, Pill } from '../../atoms'
import { AgentStatusCard } from '../../molecules'

/** Live status of every agent on the shift, with a force-offline control. */
export function AgentStatusGrid({ views, onForceOffline }: { views: FloorView[]; onForceOffline: (agentId: string) => void }) {
  const id = useId()
  return (
    <Card labelledBy={id} className="gap-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id={id} className="text-lg leading-6 font-bold">
          Status agent
        </h2>
        <ul aria-label="Jumlah per status" className="flex flex-wrap gap-2">
          {FLOOR_STATUSES.map((status) => (
            <li key={status}>
              <Pill tone={FLOOR_STATUS[status].tone} dot={FLOOR_STATUS[status].dot} size="md">
                {status} <span className="tabular-nums">{views.filter((v) => v.status === status).length}</span>
              </Pill>
            </li>
          ))}
        </ul>
        <p className="ml-auto text-[13px] leading-5 text-ink-soft">
          Tekan “Paksa offline” pada kartu agent untuk mengeluarkannya dari routing
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
        {views.map((v) => (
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
    </Card>
  )
}
