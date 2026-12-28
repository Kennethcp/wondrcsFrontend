import { apiOrigin, resolveApiPath, type RequestOptions } from '../../api/http'
import { apiFetch } from './apiFetch'
import { ticketFields } from '../tickets'
import { callEventTone } from '../tones'
import type { CallCategory, CallerMode, Ticket, TimelineEvent, BlockReason } from '../../types'

export type Availability = 'AVAILABLE' | 'AWAY' | 'OFFLINE' | 'BUSY' | 'WRAP_UP'
export type Staff = {
  id: number
  fullName: string
  role: 'AGENT' | 'ADMIN' | 'SUPERVISOR'
  agent: { employeeCode: string; availability: Availability; statusChangedAt: string } | null
}
/**
 * Login and refresh response. The access token lives 15 minutes, the rotating refresh token 7 days.
 * The refresh fields are optional so a backend without them still works until the access token expires.
 */
export type Session = { token: string; expiresAt: string; refreshToken?: string; refreshExpiresAt?: string; staff: Staff }
export type StaffCall = {
  uuid: string
  agentId: number | null
  callerType: CallerMode
  /** Set once the caller is known: logged in, or a guest after a successful verification. */
  customerId: number | null
  customer?: CustomerDto | null
  guestName: string | null
  guestPhone: string | null
  callReason: CallCategory
  status: 'QUEUED' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | 'CANCELLED' | 'FAILED'
  verificationStatus: 'LOGGED_IN' | 'VERIFIED' | 'FAILED' | 'UNVERIFIED'
  failedVerifications: number
  /** A guest's recent transactions were confirmed. Always false for logged-in callers, who do not need it. */
  transactionCheckPassed?: boolean
  queuedAt: string
  answeredAt: string | null
  endedAt: string | null
  durationSec: number | null
  agentNotes: string | null
  candidateType: string | null
  onHoldSince?: string | null
}
export type Incoming = {
  call: StaffCall
  customer: { fullName: string; phone: string | null; cif: string } | null
  /** Transaction/card hint the wondr app sends with the call; logged-in customers only. */
  context?: { txRef?: string; txType?: string; txStatus?: string; cardLast4?: string }
  priority: boolean
  ringExpiresAt: string
}
export type CustomerDto = { id: number; cif: string; fullName: string; phone: string | null }
export type Card = { id: number; cardType: string; maskedNumber: string; status: string }
export type Blocked = { blockRef: string; blockedAt: string; reason: BlockReason }
export type CallEvent = { type: string; detail: string | null; occurredAt: string }
export type TicketDto = {
  ticketNumber: string
  category: Ticket['category']
  status: Ticket['status']
  subject: string
  customer: { fullName: string } | null
  callUuid: string | null
  createdAt: string
  createdBy?: Ticket['createdBy']
  assignedTo?: Ticket['assignedTo']
  resolutionNotes?: string | null
  events?: { message: string | null; isPublic: boolean; occurredAt: string }[]
}
export type Page<T> = { items: T[]; total: number }
export async function request<T>(path: string, token?: string, method = 'GET', body?: unknown, signal?: AbortSignal, req: Pick<RequestOptions, 'params'> = {}): Promise<T> {
  const params = req.params
  const resolvedPath = params ? resolveApiPath(path, params) : path
  return (await apiFetch<{ data: T }>(`${apiOrigin()}${resolvedPath}`, { token, method, body, signal })).data
}
export function timeline(event: CallEvent): TimelineEvent {
  return { at: Date.parse(event.occurredAt), code: event.type, detail: event.detail ?? '', tone: callEventTone(event.type) }
}
export function toAgentTicket(ticket: TicketDto): Ticket {
  return {
    ...ticketFields(ticket),
    createdBy: ticket.createdBy,
    assignedTo: ticket.assignedTo,
    notes: (ticket.events ?? []).flatMap((event) => event.message ? [{
      at: Date.parse(event.occurredAt), text: event.message, visibility: event.isPublic ? 'public' : 'internal',
    }] : []),
  }
}
