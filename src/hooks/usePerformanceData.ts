import { useEffect, useRef } from 'react'
import { listCallsSince, listTicketedCalls } from '../api/endpoints'
import { reportSince, type TeamCall } from '../utilities/performance/agentPerformance'
import type { PeriodKey } from '../types'
import { compactDate } from '../utilities/date'
import { useResource } from './useResource'

type ReportData = { calls: TeamCall[]; loadedAt: number; partial: boolean; since: number }

/** Load only the comparison window needed by the active report period. */
export function usePerformanceData(active: boolean, period: PeriodKey, now: number, agentId?: number) {
  const day = compactDate(now)
  const scope = agentId === undefined ? 'team' : String(agentId)
  const key = active ? `performance:${scope}:${day}:${period}` : null
  const cache = useRef<{ scope: string; day: string; data: ReportData } | undefined>(undefined)
  useEffect(() => { if (!active) cache.current = undefined }, [active])

  return useResource(key, async (signal) => {
    const loadedAt = Date.now()
    const since = reportSince(period, loadedAt)
    const previous = cache.current
    if (previous?.scope === scope && previous.day === day && !previous.data.partial && previous.data.since <= since) {
      return { ...previous.data, calls: previous.data.calls.filter((call) => call.at >= since) }
    }

    // Queue time is the backend's sort key; retain a small overlap for calls answered across midnight.
    const history = await listCallsSince(
      since - 3_600_000,
      signal,
      agentId === undefined ? 30 : 100,
      (call) => call.status === 'ENDED' && call.agentId !== null && (agentId === undefined || call.agentId === agentId) &&
        call.answeredAt !== null && Date.parse(call.answeredAt) >= since && Date.parse(call.answeredAt) <= loadedAt,
      'ENDED',
    )
    signal.throwIfAborted()
    const tickets = await listTicketedCalls(history.calls.map((call) => call.uuid), signal)
    signal.throwIfAborted()
    const data: ReportData = {
      loadedAt,
      since,
      partial: !history.complete || !tickets.complete,
      calls: history.calls.map((call) => ({
        agentId: String(call.agentId),
        at: Date.parse(call.answeredAt!),
        category: call.callReason,
        durationSeconds: call.durationSec ?? 0,
        needsTicket: tickets.uuids.has(call.uuid),
      })),
    }
    if (!data.partial) cache.current = { scope, day, data }
    return data
  })
}
