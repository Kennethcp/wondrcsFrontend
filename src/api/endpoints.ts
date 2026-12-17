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

/** Pages requested at the same time when a list spans several pages. */
const PAGE_CONCURRENCY = 4

/**
 * Reads pages 1…`maxPages` of a paged list: page 1 first (for the total), then the rest
 * `PAGE_CONCURRENCY` at a time instead of one by one. `take` gets each page in order and
 * returns true to stop. `complete` is false when `maxPages` ran out before the list did.
 */
async function readPages<T>(
  fetchPage: (page: number) => Promise<ApiPage<T>>,
  maxPages: number,
  take: (items: T[]) => boolean,
) {
  const first = await fetchPage(1)
  if (take(first.items)) return true
  const pageCount = Math.max(1, Math.ceil(first.total / Math.max(1, first.pageSize)))
  const lastPage = Math.min(maxPages, pageCount)
  for (let start = 2; start <= lastPage; start += PAGE_CONCURRENCY) {
    const numbers = Array.from({ length: Math.min(PAGE_CONCURRENCY, lastPage - start + 1) }, (_, i) => start + i)
    const results = await Promise.all(numbers.map(fetchPage))
    for (const result of results) if (take(result.items)) return true
  }
  return lastPage >= pageCount
}

/**
 * Every call queued since `since` (ms) that passes `keep`, newest first (the list is ordered
 * by queue time, newest first). `complete` is false when `maxPages` ran out.
 */
export async function listCallsSince(since: number, signal?: AbortSignal, maxPages = 5, keep: (call: ApiStaffCall) => boolean = () => true) {
  const calls: ApiStaffCall[] = []
  // A call queued while the pages load shifts the list by one, so a call can show up twice.
  const seen = new Set<string>()
  const complete = await readPages(
    (page) => listCalls({ page, pageSize: MAX_PAGE_SIZE }, signal),
    maxPages,
    (items) => {
      for (const call of items) {
        if (Date.parse(call.queuedAt) < since) return true
        if (!seen.has(call.uuid) && keep(call)) calls.push(call)
        seen.add(call.uuid)
      }
      return false
    },
  )
  return { calls, complete }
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
  const complete = await readPages(
    (page) => listTickets({ page }, signal),
    maxPages,
    (items) => {
      for (const t of items) if (t.callUuid) uuids.add(t.callUuid)
      return false
    },
  )
  return { uuids, complete }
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
