import type { ReactNode } from 'react'

/** Label (with optional badge) above a control, plus an error line. */
export function Field({
  label,
  htmlFor,
  extra,
  error,
  children,
}: {
  label: string
  htmlFor: string
  extra?: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label htmlFor={htmlFor} className="text-[13px] leading-4.5 font-medium">
          {label}
        </label>
        {extra}
      </div>
      {children}
      {error && <p id={`${htmlFor}-error`} aria-live="polite" className="text-xs leading-4 text-[#b42318]">{error}</p>}
    </div>
  )
}
