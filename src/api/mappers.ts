import { maskCif, maskPhone, person } from '../lib/people'
import { formatSpan } from '../lib/time'
import type { CallRecord, EscalationTicket, FloorAgent, QueuedCall, RecoveryItem, Ticket, TicketNote } from '../types'
import type {
  ApiCallbackItem,
  ApiDashboardSnapshot,
  ApiRosterEntry,
  ApiStaffCall,
  ApiStaffTicket,
  ApiStaffTicketDetail,
  ApiStaffTicketEvent,
  ApiVerificationStatus,
} from './types'

// Backend naming → frontend naming. Components only ever see the frontend types.

const ms = (iso: string) => Date.parse(iso)

const VERIFICATION: Record<ApiVerificationStatus, CallRecord['verification']> = {
  LOGGED_IN: 'AUTHENTICATED',
  VERIFIED: 'VERIFIED',
  FAILED: 'FAILED',
  UNVERIFIED: 'UNVERIFIED',
}

/** Calls that reached an outcome; QUEUED/RINGING/ONGOING/CANCELLED are not history. */
export function isHistoryCall(call: ApiStaffCall) {
  return call.status === 'ENDED' || call.status === 'MISSED' || call.status === 'FAILED'
}

/** One line of the agent's call history. The call list carries no customer name for logged-in callers. */
export function toCallRecord(call: ApiStaffCall): CallRecord {
  const guest = call.callerType === 'GUEST'
  const verification = VERIFICATION[call.verificationStatus] ?? 'UNVERIFIED'
  const guestState = verification === 'VERIFIED' ? 'terverifikasi' : verification === 'FAILED' ? '· verifikasi gagal' : ''
  return {
    id: call.uuid,
    at: ms(call.answeredAt ?? call.queuedAt),
    name: guest ? (call.guestName ?? 'Tamu') : 'Nasabah wondr',
    detail: guest ? `${maskPhone(call.guestPhone) ?? 'Tanpa nomor'} · GUEST ${guestState}`.trim() : 'Nasabah login',
    mode: call.callerType,
    category: call.callReason,
    outcome: call.status === 'ENDED' ? 'COMPLETED' : call.status === 'FAILED' ? 'FAILED' : 'MISSED',
    verification,
    durationSeconds: call.durationSec ?? 0,
  }
}

const OPEN = new Set(['CREATED', 'IN_PROGRESS'])

/** "Lewat SLA 2j" when overdue, "SLA 3j 20m lagi" when due within a day; none while paused or closed. */
function slaLabel(t: ApiStaffTicket, now: number) {
  if (!OPEN.has(t.status)) return undefined
  const due = ms(t.slaDueAt)
  if (t.overdue || due < now) return `Lewat SLA ${formatSpan(now - due)}`
  return due - now <= 24 * 3_600_000 ? `SLA ${formatSpan(due - now)} lagi` : undefined
}

function toNote(e: ApiStaffTicketEvent): TicketNote | null {
  if (!e.message) return null
  if (e.type === 'INTERNAL_NOTE') return { at: ms(e.occurredAt), text: e.message, visibility: 'internal' }
  if (e.type === 'PUBLIC_UPDATE') return { at: ms(e.occurredAt), text: e.message, visibility: 'public' }
  if (e.type === 'CUSTOMER_REPLY') return { at: ms(e.occurredAt), text: `Balasan nasabah: ${e.message}`, visibility: 'public' }
  return null
}

export function toTicket(t: ApiStaffTicket | ApiStaffTicketDetail, now = Date.now()): Ticket {
  const detail = 'events' in t ? t : null
  return {
    id: t.ticketNumber,
    category: t.category,
    status: t.status,
    subject: t.subject,
    customer: t.customer?.fullName ?? maskPhone(t.contactPhone) ?? 'Tamu',
    callUuid: t.callUuid ?? '—',
    createdAt: ms(t.createdAt),
    sla: slaLabel(t, now),
    notes: detail ? detail.events.map(toNote).filter((n): n is TicketNote => n !== null) : [],
    description: detail?.description,
    resolutionNotes: t.resolutionNotes ?? undefined,
  }
}

/** A card on the Tiket & SLA board. "Waiting since" is the last update while WAITING_CUSTOMER. */
export function toEscalationTicket(t: ApiStaffTicket): EscalationTicket | null {
  if (t.status === 'COMPLETED' || t.status === 'CANCELLED') return null
  return {
    id: t.ticketNumber,
    category: t.category,
    subject: t.subject,
    status: t.status,
    assigneeId: t.assignedTo ? String(t.assignedTo.id) : undefined,
    assigneeName: t.assignedTo?.fullName,
    dueAt: ms(t.slaDueAt),
    waitingSince: t.status === 'WAITING_CUSTOMER' ? ms(t.updatedAt) : undefined,
  }
}

export function toFloorAgent(r: ApiRosterEntry): FloorAgent {
  return {
    ...person(r.id, r.fullName, r.employeeCode),
    status: r.availability,
    since: ms(r.statusChangedAt),
  }
}

/** Waiting calls; `receivedAt` anchors the wait so it keeps counting on this clock. */
export function toQueuedCalls(snapshot: ApiDashboardSnapshot, receivedAt: number): QueuedCall[] {
  return snapshot.queue.calls.map((c) => ({
    id: c.uuid,
    queue: c.priority === 'EMERGENCY' ? 'emergency' : 'standard',
    category: c.callReason,
    mode: c.callerType,
    caller: c.callerType === 'GUEST' ? 'Tamu' : 'Nasabah wondr',
    since: receivedAt - c.waitSec * 1000,
  }))
}

export function toRecoveryItem(c: ApiCallbackItem): RecoveryItem {
  const loggedIn = c.cif !== null
  const caller = c.callerName ?? (loggedIn ? 'Nasabah wondr' : 'Tamu')
  return {
    id: c.uuid,
    kind: c.status,
    at: ms(c.endedAt),
    caller,
    initials: person(c.uuid, caller).initials,
    mode: loggedIn ? 'AUTHENTICATED' : 'GUEST',
    reference: (loggedIn ? maskCif(c.cif) : maskPhone(c.callbackPhone)) ?? 'Tanpa nomor callback',
    category: c.callReason,
    reason: c.status === 'MISSED' ? 'Timeout antrean' : 'Koneksi terputus',
    attempts: 0,
  }
}
