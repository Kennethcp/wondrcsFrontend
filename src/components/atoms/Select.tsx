import type { KeyboardEvent, SelectHTMLAttributes } from 'react'

// The chevron, its room on the right and the list of choices come from `.select` in index.css.
const SHAPES = {
  /** Filters above a list. */
  pill: 'h-11 rounded-full bg-white pl-4 text-[13px] font-semibold sm:min-w-44',
  /** Next to text inputs in a form. */
  field: 'h-12 w-full rounded-[14px] bg-field pl-4 text-sm font-medium',
} as const

/**
 * Renders a native select with workspace styling.
 * @param props - Native select attributes and option children, plus the shape: a filter pill or a form field.
 */
export function Select({
  className = '',
  shape = 'pill',
  onKeyDown,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { shape?: keyof typeof SHAPES }) {
  const handleKeyDown = (event: KeyboardEvent<HTMLSelectElement>) => {
    // Escape closes only the open list, not also the dialog around it.
    if (event.key === 'Escape' && CSS.supports('selector(:open)') && event.currentTarget.matches(':open')) event.stopPropagation()
    onKeyDown?.(event)
  }
  return (
    <select
      className={`select max-w-full min-w-0 cursor-pointer border-[1.5px] border-hairline text-ink outline-none transition-colors hover:border-[#c9c9c9] focus-visible:border-[#138a84] focus-visible:ring-4 focus-visible:ring-teal/25 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-[#ededed] disabled:text-ink-soft ${SHAPES[shape]} ${className}`}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {children}
    </select>
  )
}
