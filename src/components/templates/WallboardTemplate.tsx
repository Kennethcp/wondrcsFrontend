import type { ReactNode } from 'react'

/** Live floor wallboard: queues + SLA alerts, a KPI row, then the agent grid. */
export function WallboardTemplate({ queues, alerts, kpis, agents }: { queues: ReactNode; alerts: ReactNode; kpis: ReactNode; agents: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[440fr_440fr_464fr]">
        {queues}
        <div className="grid grid-cols-1 md:col-span-2 xl:col-span-1">{alerts}</div>
      </div>
      {kpis}
      {agents}
    </div>
  )
}
