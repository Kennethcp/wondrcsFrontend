/**
 * Renders a compact trend chart using the provided numeric values.
 * @param props - Chart values, accessible label, minimum axis span and optional color classes.
 */
export function Sparkline({
  values,
  label,
  minSpan = 8,
  className = 'text-orange',
}: {
  values: number[]
  label: string
  minSpan?: number
  className?: string
}) {
  const w = 120
  const h = 28
  const pad = 3
  const min = Math.min(...values)
  const span = Math.max(Math.max(...values) - min, minSpan)
  const points = values.map((v, i) => {
    const x = pad + (i * (w - 2 * pad)) / Math.max(1, values.length - 1)
    const y = h - pad - ((v - min) / span) * (h - 2 * pad)
    return [x, y] as const
  })
  const last = points.at(-1)

  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${w} ${h}`} className={`h-7 w-30 overflow-visible ${className}`}>
      <polyline
        points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && <circle cx={last[0]} cy={last[1]} r={3} fill="currentColor" stroke="white" strokeWidth={1.5} />}
    </svg>
  )
}
