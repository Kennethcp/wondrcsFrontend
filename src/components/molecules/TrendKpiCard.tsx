import type { ReactNode } from 'react'
import { Pill, type PillTone } from '../atoms'

const CHIPS = {
  orange: 'bg-[#ffe9da]',
  teal: 'bg-[#def4f1]',
  red: 'bg-[#fce4e4]',
  lime: 'bg-[#f4f8d0]',
} as const

/** KPI with an icon chip and a change badge (Performa agent; render inside a <dl>). */
export function TrendKpiCard({
  icon,
  iconTone,
  badge,
  label,
  value,
  caption,
}: {
  icon: ReactNode
  iconTone: keyof typeof CHIPS
  badge: { label: string; tone: PillTone }
  label: string
  value: string
  caption: string
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[20px] bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span aria-hidden="true" className={`grid size-10 place-items-center rounded-full ${CHIPS[iconTone]}`}>
          {icon}
        </span>
        <Pill tone={badge.tone} size="md">
          {badge.label}
        </Pill>
      </div>
      <div className="min-w-0">
        <dt className="text-[13px] leading-5 text-ink-soft">{label}</dt>
        <dd className="mt-1 truncate text-[34px] leading-11 font-bold tabular-nums">{value}</dd>
        <dd className="mt-1 text-xs leading-4 text-ink-soft">{caption}</dd>
      </div>
    </div>
  )
}
