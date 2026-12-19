import { formatClock } from '../../../utilities/time'
import { Card, Heading, ProgressBar } from '../../atoms'

export function WrapUpTimerCard({ secondsLeft, total }: { secondsLeft: number; total: number }) {
  return (
    <Card className="gap-4" labelledBy="wrap-timer-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Heading id="wrap-timer-title">Waktu wrap-up</Heading>
          <p className="mt-1 max-w-58 text-[13px] leading-4.5 text-ink-soft">
            Selesaikan catatan dan tiket sebelum kembali AVAILABLE.
          </p>
        </div>
        <p className="text-[40px] leading-12 font-bold tabular-nums" role="timer" aria-label="Sisa waktu wrap-up">
          {formatClock(secondsLeft)}
        </p>
      </div>
      <ProgressBar value={total - secondsLeft} max={total} label="Progres wrap-up" />
    </Card>
  )
}
