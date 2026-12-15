import type { ReadinessCheck } from '../../../hooks/useReadiness'
import { Card, Heading } from '../../atoms'
import { ChecklistItem } from '../../molecules'

/** "Kesiapan perangkat": live checks of the microphone, the call server and the TURN relay. */
export function ReadinessCard({ checks }: { checks: ReadinessCheck[] }) {
  return (
    <Card className="h-full gap-3" labelledBy="home-readiness">
      <Heading id="home-readiness">Kesiapan perangkat</Heading>
      <ul className="flex flex-col gap-3" aria-live="polite">
        {checks.map((check) => (
          <ChecklistItem key={check.label} state={check.state} size="compact" soft muted={check.state === 'todo'} srStatus>
            {check.label}
          </ChecklistItem>
        ))}
      </ul>
      <p className="mt-auto text-xs leading-4.5 text-ink-soft">
        Semua harus tercentang agar panggilan bisa dijawab dengan audio dua arah.
      </p>
    </Card>
  )
}
