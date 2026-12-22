import { getDashboardSnapshot, listCallbacks, listTickets } from '../api/endpoints'
import type { ApiTicketStatus } from '../api/types'
import type { supervisorRoutes } from '../utilities/routing/workspaceRoutes'
import { useResource } from './useResource'

const OPEN_STATUSES: readonly ApiTicketStatus[] = ['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER']

/** How often the wallboard snapshot is refreshed (until the SSE stream is wired in). */
export const SNAPSHOT_POLL_MS = 5_000

/**
 * Supervisor data from the backend: the wallboard snapshot (polled), open
 * and completed tickets for the SLA board, and on-demand recovery totals for history.
 * Only the resources needed by the current page are enabled.
 */
export function useSupervisorLive(page: keyof typeof supervisorRoutes, reviewRecovery = false) {
  const wallboard = page === 'Wallboard'
  const recovery = page === 'Riwayat' && reviewRecovery
  const ticketBoard = page === 'Tiket & SLA'
  const needsSnapshot = wallboard || ticketBoard || page === 'Performa'
  const snapshot = useResource(
    needsSnapshot ? 'snapshot' : null,
    async (signal) => ({
      snapshot: await getDashboardSnapshot(signal),
      receivedAt: Date.now(),
    }),
    { pollMs: wallboard ? SNAPSHOT_POLL_MS : ticketBoard ? 30_000 : undefined },
  )
  const tickets = useResource(ticketBoard ? 'board-tickets' : null, async (signal) => {
    const [open, completed] = await Promise.all([
      listTickets({ status: OPEN_STATUSES }, signal),
      listTickets({ status: ['COMPLETED'] }, signal),
    ])
    return { items: [...open.items, ...completed.items] }
  }, { pollMs: 30_000 })
  const callbacks = useResource(
    recovery ? 'callbacks' : null,
    async (signal) => {
      const [open, handled] = await Promise.all([
        listCallbacks({ handled: false, pageSize: 1 }, signal),
        listCallbacks({ handled: true, pageSize: 1 }, signal),
      ])
      return { openTotal: open.total, handledTotal: handled.total }
    },
  )
  return { snapshot, tickets, callbacks }
}

export type SupervisorLive = ReturnType<typeof useSupervisorLive>
