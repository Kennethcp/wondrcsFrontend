import type { ApiCallEvent, ApiStaffCall } from '../api/types'
import type { WatchAlertType } from '../types'

export type DashboardAlert = { kind: WatchAlertType; callUuid: string; agentId: number | null; at: string }

export const alertKey = (alert: DashboardAlert) => `${alert.callUuid}:${alert.kind}:${Date.parse(alert.at)}`

/** The stream emits a verification alert only when verification finally locks. */
export function alertsFromCall(call: ApiStaffCall, events: readonly ApiCallEvent[]): DashboardAlert[] {
  const fraud = events.filter((event) => event.type === 'FRAUD_REPORTED')
  const failures = events.filter((event) => event.type === 'VERIFICATION_FAILED')
  const finalFailure = call.verificationStatus === 'FAILED' || call.failedVerifications >= 3
    ? failures.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))[0]
    : undefined
  const alerts: DashboardAlert[] = fraud.map((event) => ({ kind: 'FRAUD_REPORTED', callUuid: call.uuid, agentId: call.agentId, at: event.occurredAt }))
  if (finalFailure) alerts.push({ kind: 'VERIFICATION_FAILED', callUuid: call.uuid, agentId: call.agentId, at: finalFailure.occurredAt })
  return alerts
}

/** Persisted event time is authoritative; match live notifications one-to-one because their timestamp is assigned after commit. */
export function mergeFraudAlerts(saved: readonly DashboardAlert[], live: readonly DashboardAlert[]) {
  const history = [...new Map(saved.map((alert) => [alertKey(alert), alert])).values()]
  const matched = new Set<number>()
  const fresh = [...new Map(live.map((alert) => [alertKey(alert), alert])).values()].filter((alert) => {
    let closest = -1
    let distance = 30_001
    history.forEach((stored, index) => {
      if (matched.has(index) || stored.callUuid !== alert.callUuid || stored.kind !== alert.kind) return
      const delta = Math.abs(Date.parse(stored.at) - Date.parse(alert.at))
      if (delta < distance) {
        closest = index
        distance = delta
      }
    })
    if (closest === -1) return true
    matched.add(closest)
    return false
  })
  return [...history, ...fresh].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

/** Read a complete SSE alert frame, ignoring heartbeat, snapshot and malformed frames. */
export function parseDashboardAlert(frame: string): DashboardAlert | null {
  const lines = frame.split(/\r?\n/)
  if (!lines.some((line) => line.startsWith('event:') && line.slice(6).trim() === 'alert')) return null
  const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).replace(/^ /, '')).join('\n')
  try {
    const value = JSON.parse(data) as DashboardAlert | null
    if (!value || !['FRAUD_REPORTED', 'VERIFICATION_FAILED'].includes(value.kind) || typeof value.callUuid !== 'string' || !value.callUuid || (value.agentId !== null && !Number.isSafeInteger(value.agentId)) || typeof value.at !== 'string' || !Number.isFinite(Date.parse(value.at))) return null
    return value
  } catch {
    return null
  }
}
