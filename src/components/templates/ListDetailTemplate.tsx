import type { ReactNode } from 'react'

export function ListDetailTemplate({ list, detail }: { list: ReactNode; detail: ReactNode }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[420fr_936fr]">
      {list}
      {detail}
    </div>
  )
}
