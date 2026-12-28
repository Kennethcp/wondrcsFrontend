import { useId } from 'react'
import { teamAgent } from '../../../data/supervisorSample'
import { dayMonth } from '../../../utilities/date'
import type { LowRating } from '../../../types'
import { Card } from '../../atoms'
import { RatingCard } from '../../molecules'

/** 1★–2★ CALL_FEEDBACK that needs a recovery follow-up. */
export function LowRatingInbox({
  ratings,
  playingRecordingId,
  onPlay,
  onContact,
}: {
  ratings: LowRating[]
  playingRecordingId: string
  onPlay: (rating: LowRating) => void
  onContact: (rating: LowRating) => void
}) {
  const id = useId()
  const open = ratings.filter((r) => !r.contacted).length
  return (
    <Card labelledBy={id} className="gap-5">
      <div>
        <h2 id={id} className="text-lg leading-6 font-bold">
          Inbox rating rendah
        </h2>
        <p className="mt-1 text-[13px] leading-4.5 text-ink-soft">
          1★–2★ · {open ? `${open} perlu tindak lanjut pemulihan` : 'semua sudah dihubungi'}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {ratings.map((r) => (
          <RatingCard
            key={r.id}
            customer={r.customer}
            stars={r.stars}
            comment={r.comment}
            meta={`Agent ${teamAgent(r.agentId).name} · ${dayMonth(r.at)}`}
            selected={Boolean(r.recordingId) && r.recordingId === playingRecordingId}
            canPlay={Boolean(r.recordingId)}
            contacted={r.contacted}
            onPlay={() => onPlay(r)}
            onContact={() => onContact(r)}
          />
        ))}
      </ul>
    </Card>
  )
}
