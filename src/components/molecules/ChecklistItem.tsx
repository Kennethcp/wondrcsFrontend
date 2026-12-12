import type { ReactNode } from 'react'
import { CheckMark } from '../atoms'

const SIZES = {
  sm: 'gap-2.5 text-sm leading-5.5',
  md: 'gap-3 text-sm leading-5',
  compact: 'gap-3 text-[13px] leading-4.5',
} as const

export function ChecklistItem({
  state,
  size = 'md',
  soft = false,
  muted = false,
  srStatus = false,
  children,
}: {
  state: 'done' | 'todo' | 'denied'
  size?: keyof typeof SIZES
  soft?: boolean
  muted?: boolean
  /** Announce done/todo to screen readers. */
  srStatus?: boolean
  children: ReactNode
}) {
  return (
    <li className={`flex items-center font-medium ${SIZES[size]} ${muted ? 'text-ink-soft' : ''} ${state === 'denied' ? 'text-[#8c8c8c]' : ''}`}>
      <CheckMark state={state} size={size === 'sm' ? 'sm' : 'md'} soft={soft} />
      {children}
      {srStatus && <span className="sr-only">{state === 'done' ? '(selesai)' : '(belum)'}</span>}
    </li>
  )
}
