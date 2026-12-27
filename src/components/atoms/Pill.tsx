import type { ReactNode } from 'react'

// Pill colour pairs from the Agent Console designs.
const TONES = {
  dark: { pill: 'bg-ink text-white', dot: 'bg-[#e5484d]' },
  red: { pill: 'bg-[#fde8e8] text-[#b42318]', dot: 'bg-[#e5484d]' },
  teal: { pill: 'bg-[#def4f1] text-[#0e6b63]', dot: 'bg-[#2bb3a8]' },
  mint: { pill: 'bg-[#c2f0ed] text-[#138a84]', dot: 'bg-teal' },
  lime: { pill: 'bg-[#f4f8cf] text-[#6b7410]', dot: 'bg-[#6b7410]' },
  limeStrong: { pill: 'bg-lime text-ink', dot: 'bg-ink' },
  orange: { pill: 'bg-[#ffe9da] text-[#b8541a]', dot: 'bg-[#b8541a]' },
  purple: { pill: 'bg-[#ece6fa] text-[#5b43a6]', dot: 'bg-purple' },
  gray: { pill: 'bg-[#ededed] text-ink', dot: 'bg-ink' },
  soft: { pill: 'bg-field text-ink-soft', dot: 'bg-ink-soft' },
  white: { pill: 'bg-white text-ink', dot: 'bg-teal' },
  whiteTeal: { pill: 'bg-white text-[#138a84]', dot: 'bg-teal' },
  brand: { pill: 'bg-orange text-ink', dot: 'bg-ink' },
  danger: { pill: 'bg-[#e5484d] text-white', dot: 'bg-white' },
  muted: { pill: 'bg-[#ededed] text-ink-soft', dot: 'bg-[#b5b5b5]' },
  good: { pill: 'bg-[#e3f6ec] text-[#1b7a50]', dot: 'bg-[#1b7a50]' },
  outline: { pill: 'bg-white text-ink ring-1 ring-hairline', dot: 'bg-ink' },
} as const

export type PillTone = keyof typeof TONES

type PillProps = {
  tone: PillTone
  /** Show a status dot; pass a Tailwind bg-* class to override its colour. */
  dot?: boolean | string
  size?: 'sm' | 'md'
  children: ReactNode
}

/**
 * Renders a semantic status badge.
 * @param props - Status tone, optional status dot and size, and badge content.
 */
export function Pill({ tone, dot = false, size = 'sm', children }: PillProps) {
  // A code the backend added later has no tone yet: show it in grey instead of crashing the page.
  const t = TONES[tone] ?? TONES.gray
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 font-bold whitespace-nowrap ${
        size === 'md' ? 'h-6.5 text-xs leading-4.25' : 'h-6 text-[11px] leading-3.75'
      } ${t.pill}`}
    >
      {dot && <span aria-hidden="true" className={`size-2 rounded-full ${typeof dot === 'string' ? dot : t.dot}`} />}
      {children}
    </span>
  )
}
