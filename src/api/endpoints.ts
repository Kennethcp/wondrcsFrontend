import { api } from './http'
import type {
  ApiAnswerCallResponse,
  ApiAvailability,
  ApiCallbackItem,
  ApiCallEvent,
  ApiCard,
  ApiCardBlocked,
  ApiCardBlockReason,
  ApiCustomer,
  ApiDashboardSnapshot,
  ApiPage,
  ApiPlaybackUrl,
  ApiRecording,
  ApiRecordingDetail,
  ApiStaff,
  ApiStaffCall,
  ApiStaffSession,
  ApiStaffTicket,
  ApiStaffTicketDetail,
  ApiTicketCategory,
  ApiTicketPriority,
  ApiTicketStatus,
  ApiTurnCredentials,
  ApiVerification,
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
  query: {
    status?: readonly ApiTicketStatus[]
    assignedTo?: 'me' | number
    unassigned?: boolean
    overdue?: boolean
    cif?: string
    callUuid?: string
    page?: number
    pageSize?: number
  },
  signal?: AbortSignal,
) => api<ApiPage<ApiStaffTicket>>('/api/tickets', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })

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

export const getTicket = (ticketNumber: string, signal?: AbortSignal) =>
  api<ApiStaffTicketDetail>(`/api/tickets/${encodeURIComponent(ticketNumber)}`, { signal })

export const updateTicket = (
  ticketNumber: string,
  changes: { status?: ApiTicketStatus; assignedTo?: number; resolutionNotes?: string; message?: string },
) => api<ApiStaffTicketDetail>(`/api/tickets/${encodeURIComponent(ticketNumber)}`, { method: 'PATCH', body: changes })

export const createTicket = (ticket: {
  callUuid: string
  category: ApiTicketCategory
  subject: string
  description: string
  priority?: ApiTicketPriority
  contactPhone?: string
}) => api<ApiStaffTicketDetail>('/api/tickets', { method: 'POST', body: ticket })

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

// ── Agent: own profile & availability ──────────────────────────────────────

export const getStaffMe = (signal?: AbortSignal) => api<ApiStaff>('/api/auth/staff/me', { signal })

/** OFFLINE, AVAILABLE or AWAY (BUSY and WRAP_UP are set by the system; from WRAP_UP, AVAILABLE = "ready now"). */
export const setMyAvailability = (availability: Extract<ApiAvailability, 'OFFLINE' | 'AVAILABLE' | 'AWAY'>) =>
  api<ApiStaff>('/api/staff/me/availability', { method: 'PUT', body: { availability } })

export const getTurnCredentials = (signal?: AbortSignal) => api<ApiTurnCredentials>('/api/turn-credentials', { signal })

// ── Calls in progress (assigned agent) ─────────────────────────────────────

const call = (uuid: string, rest = '') => `/api/calls/${encodeURIComponent(uuid)}${rest}`

export const getCall = (uuid: string, signal?: AbortSignal) => api<ApiStaffCall>(call(uuid), { signal })
export const getCallEvents = (uuid: string, signal?: AbortSignal) => api<ApiCallEvent[]>(call(uuid, '/events'), { signal })
/** A fresh call token + ICE servers for a call still QUEUED/RINGING/ONGOING (rejoin after a page reload). */
export const createCallSession = (uuid: string) =>
  api<{ call: ApiStaffCall; session: ApiAnswerCallResponse['session'] }>(call(uuid, '/session'), { method: 'POST' })
export const answerCall = (uuid: string) => api<ApiAnswerCallResponse>(call(uuid, '/answer'), { method: 'POST' })
export const rejectCall = (uuid: string) => api<ApiStaffCall>(call(uuid, '/reject'), { method: 'POST' })
export const endCall = (uuid: string, notes?: string) =>
  api<ApiStaffCall>(call(uuid, '/end'), { method: 'POST', body: notes ? { notes } : {} })
export const saveCallNotes = (uuid: string, notes: string) => api<ApiStaffCall>(call(uuid, '/notes'), { method: 'PUT', body: { notes } })
export const verifyCaller = (uuid: string, answers: { phone: string; birthDate: string; motherMaidenName: string }) =>
  api<ApiVerification>(call(uuid, '/verify'), { method: 'POST', body: answers })
export const listCallCards = (uuid: string, signal?: AbortSignal) => api<ApiCard[]>(call(uuid, '/cards'), { signal })
export const blockCard = (uuid: string, cardId: number, reason: ApiCardBlockReason) =>
  api<ApiCardBlocked>(call(uuid, `/cards/${cardId}/block`), { method: 'POST', body: { reason } })
export const reportFraud = (uuid: string, summary: string) =>
  api<ApiStaffCall>(call(uuid, '/fraud-report'), { method: 'POST', body: { summary } })

// ── Call recordings (SUPERVISOR; playback links SUPERVISOR only) ───────────

export const listRecordings = (
  query: { from?: string; to?: string; agentId?: number; page?: number; pageSize?: number },
  signal?: AbortSignal,
) => api<ApiPage<ApiRecording>>('/api/recordings', { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })
export const getRecording = (uuid: string, signal?: AbortSignal) => api<ApiRecordingDetail>(call(uuid, '/recording'), { signal })
/** Issues a 5-minute playback link; written to the recording's access trail (ISSUED). */
export const getPlaybackUrl = (uuid: string) => api<ApiPlaybackUrl>(call(uuid, '/recording-url'))

// ── Customers ──────────────────────────────────────────────────────────────

export const getCustomer = (cif: string, signal?: AbortSignal) => api<ApiCustomer>(`/api/customers/${encodeURIComponent(cif)}`, { signal })
export const listCustomerCalls = (cif: string, query: { from?: string; to?: string; page?: number; pageSize?: number }, signal?: AbortSignal) =>
  api<ApiPage<ApiStaffCall>>(`/api/customers/${encodeURIComponent(cif)}/calls`, { query: { pageSize: MAX_PAGE_SIZE, ...query }, signal })
