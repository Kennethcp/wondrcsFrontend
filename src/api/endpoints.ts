import { api } from './http'
import type {
  ApiCallEvent,
  ApiCallbackItem,
  ApiDashboardSnapshot,
  ApiPage,
  ApiPerformanceReport,
  ApiStaff,
  ApiStaffCall,
  ApiStaffSession,
  ApiStaffRole,
  ApiRecording,
  ApiRecordingDetail,
  ApiPlaybackUrl,
  ApiStaffTicket,
  ApiStaffTicketDetail,
  ApiTeamPerformanceReport,
  ApiTicketStatus,
} from './types'
import type { PeriodKey } from '../types'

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
 * Every call queued since `since` (ms) that passes `keep`, newest first (the list is ordered
 * by queue time, newest first). `complete` is false when `maxPages` ran out.
 */
export async function listCallsSince(
  since: number,
  signal?: AbortSignal,
  maxPages = 5,
  keep: (call: ApiStaffCall) => boolean = () => true,
  status?: ApiStaffCall['status'],
) {
  const calls = new Map<string, ApiStaffCall>()
  let complete = false
  for (let page = 1; page <= maxPages; page++) {
    signal?.throwIfAborted()
    const result = await listCalls({ page, pageSize: MAX_PAGE_SIZE, status }, signal)
    for (const call of result.items) {
      if (Date.parse(call.queuedAt) < since) break
      if (keep(call)) calls.set(call.uuid, call)
    }
    const oldest = result.items.at(-1)
    complete = !oldest || Date.parse(oldest.queuedAt) < since || page * result.pageSize >= result.total
    if (complete) break
  }
  return { calls: [...calls.values()], complete }
}

/**
 * Read only enough pages for the initial history view. Agents can also retain
 * calls near the day boundary so their daily summary stays available.
 */
export async function listRecentCalls(
  signal: AbortSignal,
  keep: (call: ApiStaffCall) => boolean,
  { limit = 15, pageSize = 15, includeSince }: { limit?: number; pageSize?: number; includeSince?: number } = {},
) {
  const calls = new Map<string, ApiStaffCall>()
  let complete: boolean
  let total: number
  for (let page = 1; ; page++) {
    signal.throwIfAborted()
    const result = await listCalls({ page, pageSize }, signal)
    for (const call of result.items) {
      if (keep(call)) calls.set(call.uuid, call)
    }
    total = result.total
    complete = result.items.length === 0 || page * result.pageSize >= result.total
    const oldest = result.items.at(-1)
    const hasDailyHistory = includeSince === undefined || !oldest || Date.parse(oldest.queuedAt) < includeSince
    // Avoid an unbounded scan on first render if many records don't match.
    // Today's Agent summary still reads through the relevant date boundary.
    if (complete || (hasDailyHistory && (calls.size >= limit || page >= 4))) break
  }
  const records = [...calls.values()]
  const visible = includeSince === undefined ? records.slice(0, limit) : records
  return { calls: visible, complete: complete && visible.length === records.length, total }
}

// ── Tickets ────────────────────────────────────────────────────────────────

export const listTickets = (
  query: { status?: readonly ApiTicketStatus[]; assignedTo?: 'me' | number; unassigned?: boolean; overdue?: boolean; page?: number; pageSize?: number; callUuid?: string; category?: ApiStaffTicket['category']; q?: string },
  signal?: AbortSignal,
) => api<ApiPage<ApiStaffTicket>>('/api/tickets', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })

export const getTicket = (ticketNumber: string, signal?: AbortSignal) =>
  api<ApiStaffTicketDetail>('/api/tickets/:ticketNo', { params: { ticketNo: ticketNumber }, signal })

export const updateTicket = (
  ticketNumber: string,
  changes: { status?: ApiTicketStatus; assignedTo?: number; resolutionNotes?: string; message?: string },
) => api<ApiStaffTicketDetail>('/api/tickets/:ticketNo', { method: 'PATCH', params: { ticketNo: ticketNumber }, body: changes })

export const addTicketNote = (ticketNumber: string, message: string, isPublic: boolean) =>
  api<ApiStaffTicketDetail>('/api/tickets/:ticketNo/notes', { method: 'POST', params: { ticketNo: ticketNumber }, body: { message, isPublic } })

// ── Staff ──────────────────────────────────────────────────────────────────

export const listStaff = (page: number, signal?: AbortSignal, role?: ApiStaffRole, pageSize = 20, q?: string) =>
  api<ApiPage<ApiStaff>>('/api/staff', { query: { page, pageSize, role, q }, signal })

/**
 * Staff directory search. The backend matches names and emails in any case but employee codes only
 * as stored ("DEV-AGENT-01"), so a search without results is tried once more in capitals.
 */
export async function searchStaff({ page, role, q }: { page: number; role?: ApiStaffRole; q?: string }, signal?: AbortSignal) {
  const result = await listStaff(page, signal, role, undefined, q || undefined)
  const capitals = q?.toUpperCase()
  return result.total === 0 && capitals && capitals !== q ? listStaff(page, signal, role, undefined, capitals) : result
}

export const getStaff = (id: number, signal?: AbortSignal) =>
  api<ApiStaff>('/api/staff/:id', { params: { id }, signal })

type StaffProfileInput = { fullName: string; email: string }

/** The server generates an agent's employee code; the response carries it. */
export const createStaff = (body: StaffProfileInput & { role: ApiStaffRole; password: string }) =>
  api<ApiStaff>('/api/staff', { method: 'POST', body })

export const updateStaff = (id: number, body: Partial<StaffProfileInput> & { password?: string; isActive?: boolean }) =>
  api<ApiStaff>('/api/staff/:id', { method: 'PATCH', params: { id }, body })

export const deactivateStaff = (id: number) =>
  api<ApiStaff>('/api/staff/:id', { method: 'DELETE', params: { id } })

export const forceAgentOffline = (staffId: number, endActiveCall = false) =>
  api<ApiStaff>('/api/staff/:id/force-offline', { method: 'POST', params: { id: staffId }, body: { endActiveCall } })

// ── Supervisor dashboard ───────────────────────────────────────────────────

export const getDashboardSnapshot = (signal?: AbortSignal) => api<ApiDashboardSnapshot>('/api/dashboard/snapshot', { signal })

/** MISSED/FAILED calls of one Asia/Jakarta day (today by default); `handled` = a ticket exists for the call. */
export const listCallbacks = (query: { handled?: boolean; date?: string; page?: number; pageSize?: number }, signal?: AbortSignal) =>
  api<ApiPage<ApiCallbackItem>>('/api/dashboard/callbacks', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })

// ── Performance reports ────────────────────────────────────────────────────

export const getTeamPerformance = (period: PeriodKey, signal?: AbortSignal) =>
  api<ApiTeamPerformanceReport>('/api/dashboard/performance', { query: { period }, signal })

/** The signed-in agent's own calls. */
export const getMyPerformance = (period: PeriodKey, signal?: AbortSignal) =>
  api<ApiPerformanceReport>('/api/staff/me/performance', { query: { period }, signal })

export const getCall = (uuid: string, signal?: AbortSignal) =>
  api<ApiStaffCall>('/api/calls/:uuid', { params: { uuid }, signal })
export const getCallEvents = (uuid: string, signal?: AbortSignal) =>
  api<ApiCallEvent[]>('/api/calls/:uuid/events', { params: { uuid }, signal })
export const listRecordings = (
  query: { from?: string; to?: string; agentId?: number; page?: number; pageSize?: number },
  signal?: AbortSignal,
) => api<ApiPage<ApiRecording>>('/api/recordings', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })
export const getRecording = (uuid: string, signal?: AbortSignal) =>
  api<ApiRecordingDetail>('/api/calls/:uuid/recording', { params: { uuid }, signal })
/** Issues a 5-minute playback link; written to the recording's access trail (ISSUED). */
export const getPlaybackUrl = (uuid: string) =>
  api<ApiPlaybackUrl>('/api/calls/:uuid/recording-url', { params: { uuid } })
