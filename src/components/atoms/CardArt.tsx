import type { DebitCard } from '../../types'

const ART = {
  orange: { bg: 'bg-orange', shape: 'bg-[#fea86b]' },
  teal: { bg: 'bg-[#72dcd3]', shape: 'bg-white' },
  purple: { bg: 'bg-purple', shape: 'bg-white' },
} as const

/**
 * Renders the miniature debit-card illustration.
 * @param props - Card artwork palette and whether to render the larger variant.
 */
export function CardArt({ art, large = false }: { art: DebitCard['art']; large?: boolean }) {
  const a = ART[art]
  return (
    <span
      aria-hidden="true"
      className={`relative isolate block shrink-0 overflow-hidden rounded-lg ${a.bg} ${large ? 'h-13 w-21' : 'h-12 w-19'}`}
    >
      <span className={`absolute -top-5.5 left-9.5 -z-10 size-15 rounded-full ${a.shape} ${art === 'orange' ? '' : 'opacity-60'}`} />
      <span className="absolute bottom-2 left-2 text-[11px] leading-3.5 font-bold">BNI</span>
    </span>
  )
}
