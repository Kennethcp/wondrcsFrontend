import type { ReactNode } from 'react'

/** Active call: call details · customer · follow-up columns, with room below for the floating call popup. */
export function CallTemplate({ left, middle, right }: { left: ReactNode; middle: ReactNode; right: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 pb-20 lg:grid-cols-[minmax(0,400fr)_minmax(0,600fr)] xl:grid-cols-[minmax(0,400fr)_minmax(0,600fr)_minmax(0,336fr)]">
      <div className="flex min-w-0 flex-col gap-5">{left}</div>
      <div className="flex min-w-0 flex-col gap-5">{middle}</div>
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2 lg:grid lg:grid-cols-2 xl:col-span-1 xl:flex">{right}</div>
    </div>
  )
}
