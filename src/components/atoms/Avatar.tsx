export function Avatar({ initials, size = 'md' }: { initials: string; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-[#c2f0ed] font-bold ${
        size === 'lg' ? 'size-16 text-[23px]' : 'size-10 text-sm'
      }`}
    >
      {initials}
    </span>
  )
}
