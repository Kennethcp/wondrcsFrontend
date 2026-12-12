import type { ReactNode } from 'react'

/** Label above a value (render inside a <dl>). */
const VALUE_SIZES = { sm: 'text-sm', md: 'text-[15px]' } as const

export function DataItem({
  label,
  value,
  size = 'sm',
  className = '',
}: {
  label: string
  value: ReactNode
  size?: keyof typeof VALUE_SIZES
  className?: string
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-xs leading-4.5 text-ink-soft">{label}</dt>
      <dd className={`mt-0.5 truncate leading-5.5 font-semibold ${VALUE_SIZES[size]}`}>{value}</dd>
    </div>
  )
}
