/** Small status dot; pass the colour as a Tailwind bg-* class. */
export function Dot({ color, size = 'md', className = '' }: { color: string; size?: 'sm' | 'md'; className?: string }) {
  return <span aria-hidden="true" className={`${size === 'sm' ? 'size-1.5' : 'size-2'} shrink-0 rounded-full ${color} ${className}`} />
}
