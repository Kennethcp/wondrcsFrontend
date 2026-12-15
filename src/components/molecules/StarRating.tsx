import { StarIcon } from '../atoms'

/** Read-only 1–5 star rating. */
export function StarRating({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span role="img" aria-label={`${value} dari ${max} bintang`} className="flex gap-1">
      {Array.from({ length: max }, (_, i) => (
        <StarIcon key={i} className={`size-3.25 ${i < value ? 'text-orange' : 'text-[#d6d6d6]'}`} />
      ))}
    </span>
  )
}
