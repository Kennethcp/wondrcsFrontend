import { api } from './http'
import type {
  ApiCallbackItem,
  ApiDashboardSnapshot,
  ApiPage,
  ApiStaff,
  ApiStaffCall,
  ApiStaffSession,
  ApiStaffTicket,
  ApiStaffTicketDetail,
  ApiTicketStatus,
} from './types'

// One function per backend endpoint used by the web console (docs/api-contract.md §4).

const MAX_PAGE_SIZE = 100

// ── Auth ───────────────────────────────────────────────────────────────────

export const loginStaff = (email: string, password: string) =>
  api<ApiStaffSession>('/api/auth/staff/login', { method: 'POST', body: { email, password } })

// ── Calls ──────────────────────────────────────────────────────────────────

export const listCalls = (query: { q?: string; status?: string; page?: number; pageSize?: number }, signal?: AbortSignal) =>
  api<ApiPage<ApiStaffCall>>('/api/calls', { query, signal })

/**
 * The agent's own calls since `since` (ms), newest first. GET /api/calls has no
 * agent or date filter, so pages are read newest-first until older than `since`.
 */
export async function listMyCalls(agentId: number, since: number, signal?: AbortSignal, maxPages = 5) {
  const mine: ApiStaffCall[] = []
  for (let page = 1; page <= maxPages; page++) {
    const result = await listCalls({ page, pageSize: MAX_PAGE_SIZE }, signal)
    let reachedOlder = false
    for (const call of result.items) {
      if (Date.parse(call.queuedAt) < since) {
        reachedOlder = true
        break
      }
      if (call.agentId === agentId) mine.push(call)
    }
    if (reachedOlder || page * result.pageSize >= result.total) break
  }
  return mine
}

// ── Tickets ────────────────────────────────────────────────────────────────

export const listTickets = (
  query: { status?: readonly ApiTicketStatus[]; assignedTo?: 'me' | number; unassigned?: boolean; overdue?: boolean; page?: number; pageSize?: number },
  signal?: AbortSignal,
) => api<ApiPage<ApiStaffTicket>>('/api/tickets', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })

export const getTicket = (ticketNumber: string, signal?: AbortSignal) =>
  api<ApiStaffTicketDetail>(`/api/tickets/${encodeURIComponent(ticketNumber)}`, { signal })

export const updateTicket = (
  ticketNumber: string,
  changes: { status?: ApiTicketStatus; assignedTo?: number; resolutionNotes?: string; message?: string },
) => api<ApiStaffTicketDetail>(`/api/tickets/${encodeURIComponent(ticketNumber)}`, { method: 'PATCH', body: changes })

export const addTicketNote = (ticketNumber: string, message: string, isPublic: boolean) =>
  api<ApiStaffTicketDetail>(`/api/tickets/${encodeURIComponent(ticketNumber)}/notes`, { method: 'POST', body: { message, isPublic } })

// ── Staff ──────────────────────────────────────────────────────────────────

export const forceAgentOffline = (staffId: number, endActiveCall = false) =>
  api<ApiStaff>(`/api/staff/${staffId}/force-offline`, { method: 'POST', body: { endActiveCall } })

// ── Supervisor dashboard ───────────────────────────────────────────────────

export const getDashboardSnapshot = (signal?: AbortSignal) => api<ApiDashboardSnapshot>('/api/dashboard/snapshot', { signal })

/** MISSED/FAILED calls of one Asia/Jakarta day (today by default); `handled` = a ticket exists for the call. */
export const listCallbacks = (query: { handled?: boolean; date?: string; page?: number; pageSize?: number }, signal?: AbortSignal) =>
  api<ApiPage<ApiCallbackItem>>('/api/dashboard/callbacks', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })
