import type { ReactNode } from 'react'

/** Active call: controls · customer · follow-up columns. */
export function CallTemplate({ left, middle, right }: { left: ReactNode; middle: ReactNode; right: ReactNode }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[400fr_600fr] xl:grid-cols-[400fr_600fr_336fr]">
      <div className="flex flex-col gap-5">{left}</div>
      <div className="flex flex-col gap-5">{middle}</div>
      <div className="flex flex-col gap-5 lg:col-span-2 lg:grid lg:grid-cols-2 xl:col-span-1 xl:flex">{right}</div>
    </div>
  )
}
