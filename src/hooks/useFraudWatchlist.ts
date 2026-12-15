import { getCall, getCallEvents, listCallsSince } from '../api/endpoints'
import { toWatchAlerts } from '../api/mappers'
import type { ApiCallEvent, ApiStaffCall } from '../api/types'
import { mapLimit } from '../lib/async'
import type { WatchAlert } from '../types'
import { useResource } from './useResource'
import type { SupervisorLive } from './useSupervisorLive'

// The backend has no alert list: alerts are pushed on the SSE stream only. The
// watchlist therefore rebuilds today's alerts from the calls themselves: today's
// answered or failed-verification calls (GET /api/calls) and their CALL_EVENT trail
// (GET /api/calls/:uuid/events). Alerts from the stream are added as they arrive.

/** Pages of 100 calls read for today. */
const SCAN_PAGES = 5
/** Calls whose events are read per scan (newest first). */
const SCAN_EVENTS_MAX = 80
const CONCURRENCY = 6
const RESCAN_MS = 60_000

type CallDetail = { call: ApiStaffCall; events: ApiCallEvent[] }

const startOfToday = () => new Date().setHours(0, 0, 0, 0)

async function scanToday(signal: AbortSignal) {
  const { calls, complete } = await listCallsSince(
    startOfToday(),
    signal,
    SCAN_PAGES,
    // A fraud report needs an answered call; a failed verification marks the call FAILED.
    (c) => c.answeredAt !== null || c.verificationStatus === 'FAILED',
  )
  const scanned = calls.slice(0, SCAN_EVENTS_MAX)
  const details = await mapLimit(scanned, CONCURRENCY, async (call) => ({ call, events: await getCallEvents(call.uuid, signal) }))
  return { details, partial: !complete || scanned.length < calls.length }
}

export function useFraudWatchlist(live: SupervisorLive, now: number) {
  const scan = useResource('fraud-scan', scanToday, { pollMs: RESCAN_MS })

  // Calls that alerted on the stream but are not (yet) in the scan.
  const scannedUuids = new Set(scan.data?.details.map((d) => d.call.uuid))
  const missing = [...new Set(live.alerts.map((a) => a.callUuid))].filter((uuid) => !scannedUuids.has(uuid)).sort()
  const extra = useResource(missing.length ? `fraud-live:${missing.join(',')}` : null, (signal) =>
    mapLimit(missing, CONCURRENCY, async (uuid): Promise<CallDetail> => {
      const [call, events] = await Promise.all([getCall(uuid, signal), getCallEvents(uuid, signal)])
      return { call, events }
    }),
  )

  const agents = new Map((live.snapshot.data?.snapshot.agents.roster ?? []).map((r) => [r.id, r.fullName]))
  const liveUuids = new Set(live.alerts.map((a) => a.callUuid))
  const byUuid = new Map<string, CallDetail>()
  for (const d of [...(scan.data?.details ?? []), ...(extra.data ?? [])]) byUuid.set(d.call.uuid, d)

  const alerts: WatchAlert[] = [...byUuid.values()].flatMap(({ call, events }) =>
    toWatchAlerts(call, events, { agent: (call.agentId && agents.get(call.agentId)) || '—', live: liveUuids, now }),
  )
  // Stream alerts whose call is still loading.
  for (const a of live.alerts) {
    if (byUuid.has(a.callUuid)) continue
    alerts.push({
      id: `${a.kind}-${a.callUuid}`,
      callUuid: a.callUuid,
      type: a.kind,
      at: Date.parse(a.at),
      caller: 'Memuat…',
      mode: 'GUEST',
      reference: '—',
      agent: (a.agentId && agents.get(a.agentId)) || '—',
      summary: 'Memuat detail panggilan…',
      duration: '—',
      verification: '—',
      action: '—',
      events: [],
      live: true,
      pending: true,
    })
  }
  alerts.sort((a, b) => b.at - a.at)

  const todayStart = startOfToday()
  const today = alerts.filter((a) => a.at >= todayStart)
  const cardsBlocked = [...byUuid.values()].reduce(
    (n, d) => n + d.events.filter((e) => e.type === 'CARD_BLOCKED' && Date.parse(e.occurredAt) >= todayStart).length,
    0,
  )

  return {
    alerts,
    totals: {
      verificationFailed: today.filter((a) => a.type === 'VERIFICATION_FAILED').length,
      fraudReported: today.filter((a) => a.type === 'FRAUD_REPORTED').length,
      cardsBlocked,
      live: live.alerts.length,
    },
    scan,
    partial: Boolean(scan.data?.partial),
  }
}

export type FraudTotals = ReturnType<typeof useFraudWatchlist>['totals']
