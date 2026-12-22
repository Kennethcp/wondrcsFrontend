/**
 * Renders a two-part horizontal indicator using a common maximum.
 * @param props - Both values, maximum, accessible label and optional size and fill colors.
 */
export function SplitBar({
  first,
  second,
  max,
  label,
  size = 'md',
  firstColor = 'bg-orange',
  secondColor = 'bg-purple',
}: {
  first: number
  second: number
  max: number
  label: string
  size?: 'sm' | 'md'
  firstColor?: string
  secondColor?: string
}) {
  const pct = (v: number) => (max > 0 ? `${(v / max) * 100}%` : '0%')
  return (
    <div role="img" aria-label={label} className={`flex w-full gap-0.5 ${size === 'sm' ? 'h-3' : 'h-4'}`}>
      {first > 0 && <span className={`h-full rounded-l-[4px] ${firstColor} ${second ? '' : 'rounded-r-[4px]'}`} style={{ width: pct(first) }} />}
      {second > 0 && <span className={`h-full rounded-r-[4px] ${secondColor} ${first ? '' : 'rounded-l-[4px]'}`} style={{ width: pct(second) }} />}
    </div>
  )
}
