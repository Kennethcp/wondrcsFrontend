import { getDashboardSnapshot, listCallbacks, listTickets } from '../api/endpoints'
import type { ApiTicketStatus } from '../api/types'
import { useResource } from './useResource'

const OPEN_STATUSES: readonly ApiTicketStatus[] = ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER']

/** How often the wallboard snapshot is refreshed (until the SSE stream is wired in). */
export const SNAPSHOT_POLL_MS = 5_000

/**
 * Supervisor data from the backend: the wallboard snapshot (polled), open
 * and completed tickets for the SLA board, and today's MISSED/FAILED callbacks.
 */
export function useSupervisorLive() {
  const snapshot = useResource(
    'snapshot',
    async (signal) => ({
      snapshot: await getDashboardSnapshot(signal),
      receivedAt: Date.now(),
    }),
    { pollMs: SNAPSHOT_POLL_MS },
  )
  const tickets = useResource('board-tickets', async (signal) => {
    const [open, completed] = await Promise.all([
      listTickets({ status: OPEN_STATUSES }, signal),
      listTickets({ status: ['COMPLETED'] }, signal),
    ])
    return { items: [...open.items, ...completed.items] }
  }, { pollMs: 30_000 })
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
  return { snapshot, tickets, callbacks }
}

export type SupervisorLive = ReturnType<typeof useSupervisorLive>
