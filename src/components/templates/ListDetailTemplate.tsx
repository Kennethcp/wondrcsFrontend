import type { ReactNode } from 'react'

export function ListDetailTemplate({ list, detail }: { list: ReactNode; detail: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,420fr)_minmax(0,936fr)]">
      <div className="min-w-0">{list}</div>
      <div className="min-w-0">{detail}</div>
    </div>
  )
}
