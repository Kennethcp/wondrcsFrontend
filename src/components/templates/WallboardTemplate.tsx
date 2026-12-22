import type { ReactNode } from 'react'

/** Live floor wallboard: queues + SLA alerts, a KPI row, then the agent grid. */
export function WallboardTemplate({ queues, alerts, kpis, agents }: { queues: ReactNode; alerts: ReactNode; kpis: ReactNode; agents: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,440fr)_minmax(0,440fr)_minmax(0,464fr)]">
        {queues}
        <div className="grid min-w-0 grid-cols-1 md:col-span-2 xl:col-span-1">{alerts}</div>
      </div>
      {kpis}
      {agents}
    </div>
  )
}
