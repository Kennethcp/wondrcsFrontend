import type { ReactNode } from 'react'

export type ChipOption<T extends string> = { value: T; label: ReactNode; count?: number }

const SIZES = {
  sm: 'h-8 px-3.5 text-xs leading-4.25',
  md: 'h-9 px-4 text-[13px]',
} as const

/** Wrapping row of single-choice chips (role="radiogroup"). */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className = '',
}: {
  options: readonly ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center gap-2 rounded-full transition ${SIZES[size]} ${
              selected ? 'bg-lime font-bold text-ink' : 'bg-white font-semibold text-ink-soft ring-1 ring-hairline hover:bg-surface'
            }`}
          >
            {option.label}
            {option.count !== undefined && <span className="text-xs tabular-nums opacity-70">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
