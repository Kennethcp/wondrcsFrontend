import type { ReactNode } from 'react'
import { useNow } from '../../stores/clockStore'

/**
 * Re-renders only what it wraps on each clock tick, so a timer (call duration, ring countdown,
 * SLA) updates every second without re-rendering the whole page around it.
 *
 *   <Ticker>{(now) => <CallBanner seconds={secondsSince(start, now)} />}</Ticker>
 */
export function Ticker({ every = 1000, children }: { every?: number; children: (now: number) => ReactNode }) {
  const now = useNow(every)
  return <>{children(now)}</>
}
