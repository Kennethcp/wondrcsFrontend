/** Chart legend entry: a swatch (square or line) and its label. */
export function LegendItem({ color, label, shape = 'square' }: { color: string; label: string; shape?: 'square' | 'line' }) {
  return (
    <li className="flex items-center gap-2 text-[13px] leading-5">
      <span aria-hidden="true" className={`shrink-0 ${shape === 'line' ? 'h-0.75 w-4 rounded-full' : 'size-2.5 rounded-[3px]'} ${color}`} />
      {label}
    </li>
  )
}
