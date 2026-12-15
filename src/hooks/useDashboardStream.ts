import { useEffect, useState } from 'react'
import { streamEvents } from '../api/sse'
import type { ApiDashboardAlert, ApiDashboardSnapshot } from '../api/types'

/** Alerts kept from the stream (newest first). */
const MAX_ALERTS = 200

export type DashboardStream = {
  /** Latest `snapshot` event and when it arrived. */
  snapshot: { snapshot: ApiDashboardSnapshot; receivedAt: number } | undefined
  /** Alerts received since the dashboard opened, newest first. */
  alerts: ApiDashboardAlert[]
  connected: boolean
}

/**
 * GET /api/dashboard/stream (SSE): `snapshot` on connect, at most once a second
 * after a change and every 5 s while calls wait; `alert` for VERIFICATION_FAILED
 * and FRAUD_REPORTED. Reconnects with backoff while the page is open.
 */
export function useDashboardStream(): DashboardStream {
  const [state, setState] = useState<DashboardStream>({ snapshot: undefined, alerts: [], connected: false })

  useEffect(() => {
    const controller = new AbortController()
    void streamEvents(
      '/api/dashboard/stream',
      {
        onOpen: () => setState((s) => ({ ...s, connected: true })),
        onDrop: () => setState((s) => ({ ...s, connected: false })),
        onEvent: (event, data) => {
          try {
            if (event === 'snapshot') {
              const snapshot = JSON.parse(data) as ApiDashboardSnapshot
              setState((s) => ({ ...s, connected: true, snapshot: { snapshot, receivedAt: Date.now() } }))
            } else if (event === 'alert') {
              const alert = JSON.parse(data) as ApiDashboardAlert
              setState((s) =>
                s.alerts.some((a) => a.callUuid === alert.callUuid && a.kind === alert.kind)
                  ? s
                  : { ...s, alerts: [alert, ...s.alerts].slice(0, MAX_ALERTS) },
              )
            }
          } catch {
            // A malformed frame is skipped; the next snapshot replaces it.
          }
        },
      },
      controller.signal,
    )
    return () => controller.abort()
  }, [])

  return state
}
