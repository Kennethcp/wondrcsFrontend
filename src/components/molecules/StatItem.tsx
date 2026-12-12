/** Inline "label value" pair used in the status bar (render inside a <dl>). */
export function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-xs leading-4.5 text-ink-soft">{label}</dt>
      <dd className="text-sm leading-5 font-bold tabular-nums">{value}</dd>
    </div>
  )
}
