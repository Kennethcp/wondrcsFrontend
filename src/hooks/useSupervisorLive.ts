import { getDashboardSnapshot, listCallbacks, listTickets } from '../api/endpoints'
import type { ApiTicketStatus } from '../api/types'
import { useDashboardStream } from './useDashboardStream'
import { useResource, type Resource } from './useResource'

const OPEN_STATUSES: readonly ApiTicketStatus[] = ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER']

/** Snapshot polling interval used only while the SSE stream is down. */
export const SNAPSHOT_POLL_MS = 5_000

type Snapshot = NonNullable<ReturnType<typeof useDashboardStream>['snapshot']>

/**
 * Supervisor data from the backend: the wallboard snapshot and security alerts
 * (SSE stream, with REST polling as the fallback), open tickets for the SLA
 * board, and today's MISSED/FAILED callbacks.
 */
export function useSupervisorLive() {
  const stream = useDashboardStream()
  const polled = useResource(
    'snapshot',
    async (signal) => ({ snapshot: await getDashboardSnapshot(signal), receivedAt: Date.now() }),
    { pollMs: stream.connected ? undefined : SNAPSHOT_POLL_MS },
  )
  // The newest of the streamed and the polled snapshot.
  const latest = [stream.snapshot, polled.data]
    .filter((s): s is Snapshot => Boolean(s))
    .sort((a, b) => b.receivedAt - a.receivedAt)[0]
  const snapshot: Resource<Snapshot> = {
    data: latest,
    error: stream.connected ? null : polled.error,
    loading: !latest && polled.loading,
    reload: polled.reload,
  }

  const tickets = useResource('board-tickets', (signal) => listTickets({ status: OPEN_STATUSES }, signal), { pollMs: 30_000 })
  const callbacks = useResource(
    'callbacks',
    async (signal) => {
      const [open, handled] = await Promise.all([
        listCallbacks({ handled: false }, signal),
        listCallbacks({ handled: true, pageSize: 1 }, signal),
      ])
      return { open, handledTotal: handled.total }
    },
    { pollMs: 30_000 },
  )
  return { snapshot, streaming: stream.connected, alerts: stream.alerts, tickets, callbacks }
}

export type SupervisorLive = ReturnType<typeof useSupervisorLive>
