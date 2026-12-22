// Avatar fills from the Agent Console and Supervisor Dashboard designs.
const TONES = {
  mint: 'bg-[#c2f0ed]',
  teal: 'bg-[#def4f1]',
  orange: 'bg-[#ffe9da]',
  lime: 'bg-[#f4f8cf]',
  purple: 'bg-[#ece6fa]',
  gray: 'bg-[#ededed]',
} as const

const SIZES = {
  xs: 'size-7 text-[10px]',
  sm: 'size-9 text-[13px]',
  md: 'size-10 text-sm',
  lg: 'size-16 text-[23px]',
} as const

export type AvatarTone = keyof typeof TONES

/**
 * Renders decorative staff or caller initials.
 * @param props - Initials, display size and the palette tone.
 */
export function Avatar({
  initials,
  size = 'md',
  tone = 'mint',
}: {
  initials: string
  size?: keyof typeof SIZES
  tone?: AvatarTone
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full font-bold ${TONES[tone]} ${SIZES[size]}`}
    >
      {initials}
    </span>
  )
}
