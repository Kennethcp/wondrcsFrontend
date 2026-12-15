import { api } from './http'
import type {
  ApiCallbackItem,
  ApiDashboardSnapshot,
  ApiPage,
  ApiStaff,
  ApiStaffCall,
  ApiStaffSession,
  ApiStaffRole,
  ApiRecording,
  ApiRecordingDetail,
  ApiPlaybackUrl,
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
  return (await listMyCallsSince(agentId, since, signal, maxPages)).calls
}

/** Like listMyCalls; `complete` is false when `maxPages` ran out before reaching `since`. */
export function listMyCallsSince(agentId: number, since: number, signal?: AbortSignal, maxPages = 5) {
  return listCallsSince(since, signal, maxPages, (call) => call.agentId === agentId)
}

/**
 * Every call queued since `since` (ms) that passes `keep`, newest first, read page by page
 * (the list is ordered by queue time, newest first). `complete` is false when `maxPages` ran out.
 */
export async function listCallsSince(since: number, signal?: AbortSignal, maxPages = 5, keep: (call: ApiStaffCall) => boolean = () => true) {
  const calls: ApiStaffCall[] = []
  for (let page = 1; page <= maxPages; page++) {
    const result = await listCalls({ page, pageSize: MAX_PAGE_SIZE }, signal)
    for (const call of result.items) {
      if (Date.parse(call.queuedAt) < since) return { calls, complete: true }
      if (keep(call)) calls.push(call)
    }
    if (page * result.pageSize >= result.total) return { calls, complete: true }
  }
  return { calls, complete: false }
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

export const listStaff = (page: number, signal?: AbortSignal) =>
  api<ApiPage<ApiStaff>>('/api/staff', { query: { page, pageSize: 20 }, signal })

type StaffProfileInput = { fullName: string; email: string; employeeCode?: string }

export const createStaff = (body: StaffProfileInput & { role: ApiStaffRole; password: string }) =>
  api<ApiStaff>('/api/staff', { method: 'POST', body })

export const updateStaff = (id: number, body: Partial<StaffProfileInput> & { password?: string; isActive?: boolean }) =>
  api<ApiStaff>(`/api/staff/${id}`, { method: 'PATCH', body })

export const deactivateStaff = (id: number) =>
  api<ApiStaff>(`/api/staff/${id}`, { method: 'DELETE' })

export const forceAgentOffline = (staffId: number, endActiveCall = false) =>
  api<ApiStaff>(`/api/staff/${staffId}/force-offline`, { method: 'POST', body: { endActiveCall } })

// ── Supervisor dashboard ───────────────────────────────────────────────────

export const getDashboardSnapshot = (signal?: AbortSignal) => api<ApiDashboardSnapshot>('/api/dashboard/snapshot', { signal })

/** MISSED/FAILED calls of one Asia/Jakarta day (today by default); `handled` = a ticket exists for the call. */
export const listCallbacks = (query: { handled?: boolean; date?: string; page?: number; pageSize?: number }, signal?: AbortSignal) =>
  api<ApiPage<ApiCallbackItem>>('/api/dashboard/callbacks', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })

/**
 * Call UUIDs that have a follow-up ticket, read from up to `maxPages` pages of
 * GET /api/tickets (the list has no "has call" filter).
 */
export async function listTicketedCalls(signal?: AbortSignal, maxPages = 10) {
  const uuids = new Set<string>()
  for (let page = 1; page <= maxPages; page++) {
    const result = await listTickets({ page }, signal)
    for (const t of result.items) if (t.callUuid) uuids.add(t.callUuid)
    if (page * result.pageSize >= result.total) return { uuids, complete: true }
  }
  return { uuids, complete: false }
}

const call = (uuid: string, rest = '') => `/api/calls/${encodeURIComponent(uuid)}${rest}`

export const getCall = (uuid: string, signal?: AbortSignal) => api<ApiStaffCall>(call(uuid), { signal })
export const listRecordings = (
  query: { from?: string; to?: string; agentId?: number; page?: number; pageSize?: number },
  signal?: AbortSignal,
) => api<ApiPage<ApiRecording>>('/api/recordings', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })
export const getRecording = (uuid: string, signal?: AbortSignal) => api<ApiRecordingDetail>(call(uuid, '/recording'), { signal })
/** Issues a 5-minute playback link; written to the recording's access trail (ISSUED). */
export const getPlaybackUrl = (uuid: string) => api<ApiPlaybackUrl>(call(uuid, '/recording-url'))
