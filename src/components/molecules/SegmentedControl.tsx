import type { ReactNode } from 'react'
import { Dot } from '../atoms'

export type SegmentOption<T extends string> = { value: T; label: ReactNode; dot?: string }

const SIZES = {
  md: { track: 'h-10', item: 'h-8' },
  lg: { track: 'h-11', item: 'h-9' },
} as const

/**
 * Pill-shaped single choice (role="radiogroup").
 * `tone` styles the chosen segment: lime fill, or white with an outline.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  labelledBy,
  size = 'md',
  tone = 'lime',
  className = '',
  disabled = false,
}: {
  options: readonly SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  label?: string
  labelledBy?: string
  size?: keyof typeof SIZES
  tone?: 'lime' | 'white'
  className?: string
  disabled?: boolean
}) {
  const s = SIZES[size]
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={`flex w-fit items-center rounded-full bg-field p-1 ${s.track} ${className}`}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`flex items-center gap-1.5 rounded-full px-4 text-[13px] leading-5 transition disabled:cursor-wait disabled:opacity-60 ${s.item} ${
              selected
                ? `font-bold text-ink ${tone === 'lime' ? 'bg-lime' : 'bg-white ring-1 ring-hairline'}`
                : 'font-medium text-ink-soft hover:bg-black/5'
            }`}
          >
            {option.dot && <Dot color={option.dot} />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
