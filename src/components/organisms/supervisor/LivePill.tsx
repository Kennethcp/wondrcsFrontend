import { Pill } from '../../atoms'

/** "LIVE" marker on read-only, auto-refreshing pages; `via` names the transport (polling now, SSE later). */
export function LivePill({ via = 'SSE' }: { via?: string }) {
  return (
    <Pill tone="red" dot size="md">
      <span className="motion-safe:animate-pulse">LIVE · {via}</span>
    </Pill>
  )
}
