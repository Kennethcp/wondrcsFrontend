import { Button } from '../atoms'
import { StarRating } from './StarRating'

/** Low-rating inbox entry (render inside a <ul>). */
export function RatingCard({
  customer,
  stars,
  comment,
  meta,
  selected,
  canPlay,
  contacted,
  onPlay,
  onContact,
}: {
  customer: string
  stars: number
  comment: string
  meta: string
  selected: boolean
  canPlay: boolean
  contacted: boolean
  onPlay: () => void
  onContact: () => void
}) {
  return (
    <li
      aria-current={selected ? 'true' : undefined}
      className={`flex flex-col gap-1.5 rounded-[18px] p-4 ${selected ? 'bg-[#f4f8cf] ring-1 ring-[#6b7410]' : 'bg-surface'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm leading-5 font-bold">{customer}</p>
        <StarRating value={stars} />
      </div>
      <p className="text-[13px] leading-4.75">“{comment}”</p>
      <p className="mt-1.5 text-xs leading-4.5 text-ink-soft">{meta}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button size="xs" className="min-w-30" onClick={onPlay} disabled={!canPlay} title={canPlay ? undefined : 'Nasabah menolak rekaman'}>
          {canPlay ? (selected ? 'Sedang diputar' : 'Putar') : 'Tidak direkam'}
        </Button>
        <Button variant="primary" size="xs" onClick={onContact} disabled={contacted}>
          {contacted ? 'Sudah dihubungi' : 'Hubungi nasabah'}
        </Button>
      </div>
    </li>
  )
}
