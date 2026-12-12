import type { SelectHTMLAttributes } from 'react'

export function Select({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-11 cursor-pointer rounded-full border-[1.5px] border-hairline bg-white px-4 text-[13px] font-semibold outline-none focus:ring-4 focus:ring-teal/25 ${className}`}
      {...props}
    >
      {children}
    </select>
  )
}
