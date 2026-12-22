/**
 * Renders a horizontal separator.
 * @param props - Optional additional style classes.
 */
export function Divider({ className = '' }: { className?: string }) {
  return <hr className={`border-[#efefef] ${className}`} />
}
