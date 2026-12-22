import { useRef, useState } from 'react'
import { getCallEvents, listCalls } from '../api/endpoints'
import { UserFacingError } from '../api/http'
import { isHistoryCall } from '../api/mappers'
import { alertKey, alertsFromCall, type DashboardAlert } from '../utilities/fraudAlerts'
import { useResource } from './useResource'

const PAGE_SIZE = 15
const EVENT_CONCURRENCY = 4
/** Reconcile only the latest small batch while Fraud Watchlist is open, in case an SSE alert was missed. */
export const FRAUD_RECONCILE_MS = 30_000

type CachedEvents = { signature: string; alerts: DashboardAlert[] }

export function useFraudHistory(enabled = true) {
  const cache = useRef(new Map<string, CachedEvents>())
  const [archive, setArchive] = useState<DashboardAlert[]>([])
  const [olderPage, setOlderPage] = useState(1)

  async function loadPage(page: number, signal: AbortSignal) {
    const response = await listCalls({ page, pageSize: PAGE_SIZE }, signal)
    // Reports require a verified/logged-in caller; only a locked verification emits a failure alert.
    const candidates = response.items.filter((call) => call.verificationStatus !== 'UNVERIFIED' || call.failedVerifications >= 3)
    const found: DashboardAlert[] = []
    let failed = false
    for (let start = 0; start < candidates.length; start += EVENT_CONCURRENCY) {
      signal.throwIfAborted()
      const batch = await Promise.allSettled(candidates.slice(start, start + EVENT_CONCURRENCY).map(async (call) => {
        const signature = `${call.status}:${call.verificationStatus}:${call.failedVerifications}:${call.endedAt}:${call.agentId}`
        const cached = cache.current.get(call.uuid)
        // Final calls cannot receive new fraud reports, so reuse their successfully loaded events.
        if (isHistoryCall(call) && cached?.signature === signature) return cached.alerts
        const events = await getCallEvents(call.uuid, signal)
        signal.throwIfAborted()
        const alerts = alertsFromCall(call, events)
        cache.current.set(call.uuid, { signature, alerts })
        return alerts
      }))
      for (const item of batch) {
        if (item.status === 'fulfilled') found.push(...item.value)
        else failed = true
      }
    }
    signal.throwIfAborted()
    setArchive((previous) => [...new Map([...previous, ...found].map((alert) => [alertKey(alert), alert])).values()])
    if (failed) throw new UserFacingError('Sebagian event belum berhasil dimuat. Coba lagi untuk melengkapi alert.')
    return { page: response.page, pageSize: response.pageSize, total: response.total }
  }

  const recent = useResource(enabled ? 'fraud-history-recent' : null, (signal) => loadPage(1, signal), { pollMs: FRAUD_RECONCILE_MS })
  const older = useResource(enabled && olderPage > 1 ? `fraud-history:${olderPage}` : null, (signal) => loadPage(olderPage, signal), { keepPrevious: true })
  const lastPage = older.data?.page ?? recent.data?.page ?? 1
  const total = recent.data?.total ?? older.data?.total ?? 0
  const hasMore = Boolean(recent.data && lastPage * PAGE_SIZE < total)

  return {
    archive, recent, older, hasMore,
    refresh: () => { cache.current.clear(); recent.reload() },
    loadMore: () => { if (hasMore && !older.loading && !older.error) setOlderPage(lastPage + 1) },
  }
}
