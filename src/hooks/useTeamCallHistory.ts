import { listCalls } from '../api/endpoints'
import { useResource } from './useResource'

export type HistoryPeriod = 'week' | 'month'

const DAY = 86_400_000
const WIB = 7 * 3_600_000
const PAGE_SIZE = 100
const MAX_PAGES = 30
const dateLabel = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export function useTeamCallHistory(period: HistoryPeriod | null, now: number) {
  // Use WIB calendar boundaries independently of the browser's time zone.
  const local = new Date(now + WIB)
  const day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
  const start = period === 'week'
    ? day - ((local.getUTCDay() + 6) % 7) * DAY
    : Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1)
  const interval = period === 'week' ? DAY : 7 * DAY

  return useResource(period ? `team-history-${period}-${day}` : null, async (signal) => {
    const buckets = Array.from({ length: Math.floor((day - start) / interval) + 1 }, (_, index) => {
      const first = start + index * interval
      const last = Math.min(first + interval - DAY, day)
      return { label: first === last ? dateLabel.format(first) : `${dateLabel.format(first)}–${dateLabel.format(last)}`, calls: 0, resolved: 0, escalated: 0 }
    })
    const seen = new Set<string>()
    let complete = false

    // The API sorts newest first. Stop at the period cutoff or when the list ends.
    for (let page = 1; page <= MAX_PAGES; page++) {
      const result = await listCalls({ page, pageSize: PAGE_SIZE }, signal)
      for (const call of result.items) {
        const timestamp = Date.parse(call.queuedAt) + WIB
        if (timestamp < start) {
          complete = true
          break
        }
        if (!Number.isFinite(timestamp) || timestamp >= day + DAY || seen.has(call.uuid)) continue
        seen.add(call.uuid)
        const bucket = buckets[Math.floor((timestamp - start) / interval)]
        bucket.calls++
        if (call.status === 'ENDED') bucket.resolved++
        else bucket.escalated++
      }
      if (complete || result.items.length === 0 || page * result.pageSize >= result.total) {
        complete = true
        break
      }
    }
    return { buckets, complete }
  })
}
