import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary: 'bg-orange text-ink hover:brightness-95',
  dark: 'bg-ink text-white hover:bg-black',
  outline: 'border-[1.5px] border-hairline bg-white text-ink hover:bg-surface',
  white: 'bg-white text-ink hover:brightness-95',
  danger: 'bg-[#e5484d] text-white hover:brightness-95',
  dangerOutline: 'border-[1.5px] border-[#f3b5b7] bg-white text-[#e5484d] hover:bg-[#fde8e8]',
  lime: 'bg-lime text-ink hover:brightness-95',
} as const

const SIZES = {
  xs: 'h-7.5 px-4 text-xs leading-4',
  sm: 'h-9.5 px-4 text-[13px] leading-4.5',
  md: 'h-10 px-5 text-sm leading-5',
  lg: 'h-13 px-6 text-base leading-5.5',
  xl: 'h-14 px-6 text-[17px] leading-6',
} as const

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

/**
 * Renders a consistent workspace button.
 * @param props - Native button attributes plus the visual variant and size; defaults to a non-submit button.
 */
export function Button({ variant = 'outline', size = 'md', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition focus-visible:ring-4 focus-visible:ring-ink/20 focus-visible:outline-none active:brightness-90 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  )
}
