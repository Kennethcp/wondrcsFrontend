import type { ReactNode } from 'react'

// KPI cards of the Supervisor frames: white on the wallboard, tinted on the
// watchlist / recovery pages, inset grey inside the VoIP diagnostics card.
const TONES = {
  white: 'bg-white shadow-card',
  purple: 'bg-[#ece6fa]',
  red: 'bg-[#fde8e8]',
  orange: 'bg-[#ffe9da]',
  teal: 'bg-[#def4f1]',
  lime: 'bg-[#f4f8cf]',
  inset: 'bg-surface',
} as const

/** Label, big figure and a caption (render inside a <dl>). */
export function StatCard({
  label,
  value,
  caption,
  tone = 'white',
  alert = false,
}: {
  label: string
  value: ReactNode
  caption?: ReactNode
  tone?: keyof typeof TONES
  /** Paint the figure red. */
  alert?: boolean
}) {
  const inset = tone === 'inset'
  const plain = tone === 'white' || inset
  return (
    <div className={`flex min-w-0 flex-col ${inset ? 'rounded-2xl px-4 py-3.5' : 'rounded-[20px] px-5 py-4.5'} ${TONES[tone]}`}>
      <dt className={`text-[13px] leading-4.5 font-medium ${plain ? 'text-ink-soft' : ''} ${inset ? 'text-xs' : ''}`}>{label}</dt>
      <dd
        className={`mt-1.5 font-bold tabular-nums ${inset ? 'text-2xl leading-7.5' : 'text-[30px] leading-9.5'} ${alert ? 'text-[#b42318]' : ''}`}
      >
        {value}
      </dd>
      {caption && <dd className={`mt-1 truncate text-xs leading-4.5 ${plain ? 'text-ink-soft' : ''}`}>{caption}</dd>}
    </div>
  )
}
