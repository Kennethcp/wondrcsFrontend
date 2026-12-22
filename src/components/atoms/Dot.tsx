/**
 * Renders a decorative status dot.
 * @param props - Tailwind color class, optional size and extra style classes.
 */
export function Dot({ color, size = 'md', className = '' }: { color: string; size?: 'sm' | 'md'; className?: string }) {
  return <span aria-hidden="true" className={`${size === 'sm' ? 'size-1.5' : 'size-2'} shrink-0 rounded-full ${color} ${className}`} />
}
