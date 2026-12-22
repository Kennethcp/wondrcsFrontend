/**
 * Renders an accessible progress indicator.
 * @param props - Current value, maximum, accessible label and optional fill color.
 */
export function ProgressBar({
  value,
  max,
  label,
  color = 'bg-[#6b7410]',
}: {
  value: number
  max: number
  label: string
  color?: string
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className="h-2.5 overflow-hidden rounded-full bg-[#ededed]"
    >
      <div className={`h-full rounded-full ${color} transition-[width] duration-1000 ease-linear`} style={{ width: `${pct}%` }} />
    </div>
  )
}
