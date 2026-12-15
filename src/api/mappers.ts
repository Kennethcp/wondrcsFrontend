import type { HandledCall } from '../lib/myPerformance'
import { maskCif, maskPhone, person } from '../lib/people'
import { dayMonth, formatClock, formatSpan } from '../lib/time'
import type {
  Caller,
  CallRecord,
  DebitCard,
  EscalationTicket,
  FloorAgent,
  QueuedCall,
  Recording,
  RecordingDetail,
  RecoveryItem,
  Ticket,
  TicketNote,
  TimelineEvent,
  WatchAlert,
} from '../types'
import type {
  ApiCallbackItem,
  ApiCallEvent,
  ApiCallEventType,
  ApiCard,
  ApiIncomingCall,
  ApiDashboardSnapshot,
  ApiRecording,
  ApiRecordingDetail,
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
    reason: c.status === 'MISSED' ? 'Tidak terjawab' : 'Koneksi terputus',
  }
}

/** A call the agent handled, for "Performa Saya"; `ticketed` holds the call UUIDs that have a follow-up ticket. */
export function toHandledCall(call: ApiStaffCall, ticketed: ReadonlySet<string>): HandledCall {
  return {
    at: ms(call.answeredAt ?? call.queuedAt),
    category: call.callReason,
    durationSeconds: call.durationSec ?? 0,
    needsTicket: ticketed.has(call.uuid),
  }
}

// ── Calls in progress ──────────────────────────────────────────────────────

const EMERGENCY_REASONS = new Set(['BLOCK_CARD', 'FRAUD_REPORT'])

/** The wondr app's transaction / card hint, e.g. "QRIS TRX-99812 · PENDING · kartu •••• 1234". */
function complaintOf(context: ApiIncomingCall['context']) {
  if (!context) return undefined
  const tx = [context.txType, context.txRef].filter(Boolean).join(' ')
  const parts = [tx, context.txStatus, context.cardLast4 && `kartu •••• ${context.cardLast4}`].filter(Boolean)
  return parts.length ? parts.join(' · ') : undefined
}

/** The caller as shown on the ring modal and during the call (agent socket `incoming_call`). */
export function toCaller({ call, customer, priority, context }: ApiIncomingCall): Caller {
  const guest = call.callerType === 'GUEST'
  const name = customer?.fullName ?? call.guestName ?? (guest ? 'Tamu' : 'Nasabah wondr')
  const emergency = priority || EMERGENCY_REASONS.has(call.callReason)
  return {
    name,
    initials: person(call.uuid, name).initials,
    mode: guest ? 'GUEST' : 'AUTHENTICATED',
    category: call.callReason,
    emergency,
    cif: customer?.cif,
    maskedCif: maskCif(customer?.cif ?? null) ?? undefined,
    maskedPhone: maskPhone(customer?.phone ?? call.guestPhone) ?? 'Tanpa nomor',
    queue: emergency ? 'Darurat' : 'Standar',
    queuedAt: ms(call.queuedAt),
    complaint: complaintOf(context),
  }
}

const CARD_ART: DebitCard['art'][] = ['orange', 'teal', 'purple']

/** "DEBIT_PLATINUM" → "Debit Platinum". */
const cardName = (type: string) =>
  type
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

export function toDebitCard(card: ApiCard, index: number): DebitCard {
  return {
    id: String(card.id),
    name: cardName(card.cardType),
    maskedNumber: card.maskedNumber.replace(/-/g, ' '),
    art: CARD_ART[index % CARD_ART.length],
    status: card.status === 'ACTIVE' ? 'ACTIVE' : 'BLOCKED',
  }
}

const EVENT_TEXT: Partial<Record<ApiCallEventType, [string, TimelineEvent['tone']]>> = {
  CREATED: ['Masuk antrean', 'orange'],
  RINGING: ['Berdering di agent', 'orange'],
  REJECTED: ['Ditolak agent', 'gray'],
  RING_TIMEOUT: ['Tidak dijawab', 'gray'],
  ANSWERED: ['Dijawab', 'teal'],
  RECONNECTED: ['Tersambung kembali', 'teal'],
  ENDED: ['Panggilan berakhir', 'gray'],
  CANCELLED: ['Dibatalkan penelepon', 'gray'],
  MISSED: ['Terlewat', 'red'],
  FAILED: ['Terputus', 'red'],
  VERIFIED: ['Tamu terverifikasi · aksi protektif terbuka', 'teal'],
  VERIFICATION_FAILED: ['Verifikasi gagal', 'red'],
  CARD_BLOCKED: ['Kartu diblokir', 'red'],
  FRAUD_REPORTED: ['Fraud dilaporkan · Supervisor diberi tahu', 'red'],
  MEDIA_CONNECTED: ['Audio tersambung', 'teal'],
  MEDIA_DISCONNECTED: ['Audio terputus', 'red'],
  MEDIA_RECONNECTED: ['Audio tersambung kembali', 'teal'],
  SIGNALING_DISCONNECTED: ['Koneksi sinyal terputus', 'red'],
  SIGNALING_RECONNECTED: ['Koneksi sinyal kembali', 'teal'],
  RECORDING_CONSENT_GIVEN: ['Nasabah setuju direkam (tombol 1)', 'teal'],
  RECORDING_CONSENT_DECLINED: ['Nasabah menolak direkam', 'purple'],
  RECORDING_STARTED: ['Rekaman dimulai', 'purple'],
  RECORDING_STOPPED: ['Rekaman selesai', 'purple'],
  TICKET_CREATED: ['Mini-Ticket dibuat', 'orange'],
}

/** GET /api/calls/:uuid/events → the call timeline card. */
export function toTimelineEvent(e: ApiCallEvent): TimelineEvent {
  const [text, tone] = EVENT_TEXT[e.type] ?? [e.type, 'gray' as const]
  return { at: ms(e.occurredAt), code: e.type, detail: e.detail ? `${text} · ${e.detail}` : text, tone }
}

// ── Security & fraud watchlist ─────────────────────────────────────────────

const VERIFICATION_TEXT: Record<ApiVerificationStatus, (failed: number) => string> = {
  LOGGED_IN: () => 'JWT wondr',
  VERIFIED: (n) => (n ? `Berhasil (percobaan ${n + 1})` : 'Berhasil'),
  FAILED: (n) => `Gagal ${n}x`,
  UNVERIFIED: (n) => (n ? `Belum · gagal ${n}x` : 'Belum diverifikasi'),
}

function durationText(call: ApiStaffCall, now: number) {
  if (call.status === 'ONGOING' && call.answeredAt) return `${formatClock((now - ms(call.answeredAt)) / 1000)} · masih aktif`
  if (call.durationSec !== null) return `${formatClock(call.durationSec)} · ${call.status === 'ENDED' ? 'selesai' : call.status.toLowerCase()}`
  return call.status.toLowerCase()
}

/** What the agent did on the call, from its events. */
function actionText(events: readonly ApiCallEvent[]) {
  const blocks = events.filter((e) => e.type === 'CARD_BLOCKED')
  const parts: string[] = []
  if (blocks.length) parts.push(blocks.length === 1 ? 'Kartu diblokir' : `${blocks.length} kartu diblokir`)
  if (events.some((e) => e.type === 'TICKET_CREATED')) parts.push('tiket dibuat')
  return parts.length ? parts.join(' · ') : 'Tidak ada aksi'
}

/**
 * The alerts of one call: FRAUD_REPORTED for each fraud report, VERIFICATION_FAILED
 * once a guest ran out of attempts. `live` holds the call UUIDs that came on the stream.
 */
export function toWatchAlerts(
  call: ApiStaffCall,
  events: readonly ApiCallEvent[],
  { agent, live, now }: { agent: string; live: ReadonlySet<string>; now: number },
): WatchAlert[] {
  const guest = call.callerType === 'GUEST'
  const base = {
    callUuid: call.uuid,
    caller: guest ? (call.guestName ?? 'Tidak dikenal') : 'Nasabah wondr',
    mode: call.callerType,
    reference: guest ? (maskPhone(call.guestPhone) ?? 'Tanpa nomor') : 'Nasabah login',
    agent,
    duration: durationText(call, now),
    verification: (VERIFICATION_TEXT[call.verificationStatus] ?? VERIFICATION_TEXT.UNVERIFIED)(call.failedVerifications),
    action: actionText(events),
    events: events.map(toTimelineEvent),
    live: live.has(call.uuid),
  }
  const alerts: WatchAlert[] = events
    .filter((e) => e.type === 'FRAUD_REPORTED')
    .map((e, i) => ({ ...base, id: `FR-${call.uuid}-${i}`, type: 'FRAUD_REPORTED', at: ms(e.occurredAt), summary: e.detail ?? 'Fraud dilaporkan agent' }))
  if (call.verificationStatus === 'FAILED') {
    const last = events.filter((e) => e.type === 'VERIFICATION_FAILED').at(-1)
    alerts.push({
      ...base,
      id: `VF-${call.uuid}`,
      type: 'VERIFICATION_FAILED',
      at: ms(last?.occurredAt ?? call.answeredAt ?? call.queuedAt),
      summary: `Tamu gagal ${call.failedVerifications}x verifikasi · aksi protektif terkunci`,
    })
  }
  return alerts
}

// ── Recordings (QA) ────────────────────────────────────────────────────────

export function toRecording(r: ApiRecording): Recording {
  return {
    id: r.callUuid,
    agent: r.agentName ?? '—',
    category: r.callReason,
    verification: (VERIFICATION_TEXT[r.verificationStatus] ?? VERIFICATION_TEXT.UNVERIFIED)(0),
    at: ms(r.startedAt),
    durationSeconds: r.durationSec,
    consentVersion: r.consentTextVersion,
    retainUntil: ms(r.retainUntil),
  }
}

const MARKER_TEXT: Partial<Record<string, [string, TimelineEvent['tone']]>> = {
  VERIFIED: ['Verifikasi', 'teal'],
  VERIFICATION_FAILED: ['Verifikasi gagal', 'red'],
  CARD_BLOCKED: ['Blokir kartu', 'red'],
  FRAUD_REPORTED: ['Fraud', 'red'],
  TICKET_CREATED: ['Tiket', 'purple'],
  MEDIA_DISCONNECTED: ['Audio putus', 'orange'],
  MEDIA_RECONNECTED: ['Audio kembali', 'teal'],
  RECONNECTED: ['Reconnect', 'orange'],
}

/** Markers on the player (events inside the recording), consent proof and the call's connection quality. */
export function toRecordingDetail(detail: ApiRecordingDetail, call: ApiStaffCall | null): RecordingDetail {
  const duration = detail.recording.durationSec
  const count = (type: string) => detail.timeline.filter((e) => e.type === type).length
  return {
    markers: detail.timeline.flatMap((e) => {
      const text = MARKER_TEXT[e.type]
      if (!text || e.offsetSec < 0 || e.offsetSec > duration) return []
      return [{ second: e.offsetSec, label: text[0], tone: text[1] }]
    }),
    consentAt: ms(detail.consent.decidedAt),
    consentHash: detail.consent.textHash,
    network: {
      path: call?.candidateType ?? null,
      mediaDrops: count('MEDIA_DISCONNECTED'),
      signalingDrops: count('SIGNALING_DISCONNECTED'),
      reconnects: count('MEDIA_RECONNECTED') + count('RECONNECTED') + count('SIGNALING_RECONNECTED'),
    },
  }
}

/** Earlier calls of a customer, newest first, as short lines for Customer 360. */
export function recentCallLine(call: ApiStaffCall) {
  const outcome = call.status === 'ENDED' ? 'selesai' : call.status === 'MISSED' ? 'terlewat' : call.status.toLowerCase()
  return `${dayMonth(ms(call.queuedAt))} · ${call.callReason} · ${outcome}`
}
