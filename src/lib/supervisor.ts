import type { AvatarTone, PillTone } from '../components/atoms'
import { WRAP_UP_SECONDS } from '../hooks/useAgentConsole'
import type {
  CallCategory,
  EscalationTicket,
  FloorAgent,
  FloorStatus,
  QueuedCall,
  QueueName,
  RecoveryItem,
  WatchAlertStatus,
  WatchAlertType,
} from '../types'
import { categoryLabel } from '../utilities/labels'
import { formatSpan, secondsSince } from '../utilities/time'

// Rules the Supervisor Dashboard derives from the live data.

export const QUEUE_SLA_SECONDS: Record<QueueName, number> = { emergency: 60, standard: 300 }
export const QUEUE_SLA_LABEL: Record<QueueName, string> = { emergency: '60 dtk', standard: '5 mnt' }
/** A BUSY agent past this is flagged on the wallboard. */
export const LONG_CALL_SECONDS = 360
export const EMERGENCY_CATEGORIES: CallCategory[] = ['BLOCK_CARD', 'FRAUD_REPORT']

export const FLOOR_STATUSES: FloorStatus[] = ['AVAILABLE', 'BUSY', 'WRAP_UP', 'AWAY', 'OFFLINE']

export const FLOOR_STATUS: Record<FloorStatus, { tone: PillTone; dot: string; avatar: AvatarTone }> = {
  AVAILABLE: { tone: 'teal', dot: 'bg-teal', avatar: 'teal' },
  BUSY: { tone: 'orange', dot: 'bg-orange', avatar: 'orange' },
  WRAP_UP: { tone: 'lime', dot: 'bg-[#6b7410]', avatar: 'lime' },
  AWAY: { tone: 'purple', dot: 'bg-purple', avatar: 'purple' },
  OFFLINE: { tone: 'muted', dot: 'bg-[#b5b5b5]', avatar: 'gray' },
}

export type FloorView = {
  agent: FloorAgent
  status: FloorStatus
  /** Seconds in the current status; null when offline. */
  seconds: number | null
  activity: string
  longCall: boolean
}

/** What the wallboard shows for an agent right now (WRAP_UP ends on its own after 30 s). */
export function floorView(agent: FloorAgent, now: number): FloorView {
  let { status, since } = agent
  if (status === 'WRAP_UP' && now - since >= WRAP_UP_SECONDS * 1000) {
    status = 'AVAILABLE'
    since += WRAP_UP_SECONDS * 1000
  }
  const seconds = status === 'OFFLINE' ? null : secondsSince(since, now)
  const activity =
    status === 'BUSY'
      ? (agent.category ? categoryLabel(agent.category) : 'Dalam panggilan')
      : status === 'AVAILABLE'
        ? 'Idle'
        : status === 'WRAP_UP'
          ? 'Buffer pasca-panggilan'
          : (agent.note ?? (status === 'AWAY' ? 'Istirahat' : 'Logout'))
  return { agent, status, seconds, activity, longCall: status === 'BUSY' && (seconds ?? 0) >= LONG_CALL_SECONDS }
}

export function queueSummary(calls: QueuedCall[], queue: QueueName, now: number) {
  const waiting = calls.filter((c) => c.queue === queue)
  const longest = waiting.reduce((max, c) => Math.max(max, secondsSince(c.since, now)), 0)
  return { waiting: waiting.length, longest, breached: longest > QUEUE_SLA_SECONDS[queue] }
}

export type SlaBreach = { call: QueuedCall; seconds: number }

/** Waiting calls past their queue's SLA, longest wait first. */
export function slaBreaches(calls: QueuedCall[], now: number): SlaBreach[] {
  return calls
    .map((call) => ({ call, seconds: secondsSince(call.since, now) }))
    .filter(({ call, seconds }) => seconds > QUEUE_SLA_SECONDS[call.queue])
    .sort((a, b) => b.seconds - a.seconds)
}

// ── Fraud watchlist ────────────────────────────────────────────────────────

export const ALERT_TYPE_TONE: Record<WatchAlertType, PillTone> = {
  FRAUD_REPORTED: 'red',
  VERIFICATION_FAILED: 'purple',
}

export const ALERT_STATUS: Record<WatchAlertStatus, { label: string; tone: PillTone }> = {
  NEW: { label: 'Baru', tone: 'brand' },
  REVIEWED: { label: 'Ditinjau', tone: 'lime' },
  CLOSED: { label: 'Selesai', tone: 'muted' },
}

// ── Recovery queue ─────────────────────────────────────────────────────────

export const RECOVERY_CATEGORY_TONE: Record<CallCategory, PillTone> = {
  CARD_REPLACEMENT: 'orange',
  BLOCK_CARD: 'red',
  FRAUD_REPORT: 'red',
  LOGIN_ISSUE: 'teal',
  GENERAL: 'muted',
}

/** Emergency categories first, then oldest first. */
export function recoveryOrder(a: RecoveryItem, b: RecoveryItem) {
  const urgent = (i: RecoveryItem) => (EMERGENCY_CATEGORIES.includes(i.category) ? 0 : 1)
  return urgent(a) - urgent(b) || a.at - b.at
}

// ── Ticket SLA board ───────────────────────────────────────────────────────

export type BoardColumn = 'UNASSIGNED' | 'OVERDUE' | 'COMPLETED' | 'IN_PROGRESS'

export const BOARD_COLUMNS: { key: BoardColumn; title: string; dot: string; panel: string; tag: string }[] = [
  { key: 'UNASSIGNED', title: 'Belum ditugaskan', dot: 'bg-orange', panel: 'bg-[#ffe9da]', tag: 'bg-[#ffe9da]' },
  { key: 'IN_PROGRESS', title: 'Diproses', dot: 'bg-teal', panel: 'bg-[#def4f1]', tag: 'bg-[#def4f1]' },
  { key: 'OVERDUE', title: 'Lewat SLA', dot: 'bg-[#e5484d]', panel: 'bg-[#fde8e8]', tag: 'bg-[#fde8e8]' },
  { key: 'COMPLETED', title: 'Selesai', dot: 'bg-purple', panel: 'bg-[#ece6fa]', tag: 'bg-[#ece6fa]' },
]

export function boardColumn(ticket: EscalationTicket, now: number): BoardColumn {
  if (ticket.status === 'COMPLETED') return 'COMPLETED'
  if (!ticket.assigneeId) return 'UNASSIGNED'
  if (ticket.status === 'WAITING_CUSTOMER') return 'IN_PROGRESS'
  return ticket.dueAt < now ? 'OVERDUE' : 'IN_PROGRESS'
}

/** SLA clock on a ticket card: time left, time overdue, or time waiting on the customer. */
export function ticketClock(ticket: EscalationTicket, now: number): { label: string; tone: PillTone } {
  if (ticket.status === 'COMPLETED') return { label: 'Selesai', tone: 'good' }
  if (ticket.assigneeId && ticket.status === 'WAITING_CUSTOMER') {
    return { label: `Menunggu ${formatSpan(now - (ticket.waitingSince ?? now))}`, tone: 'soft' }
  }
  if (ticket.dueAt < now) return { label: `Lewat ${formatSpan(now - ticket.dueAt)}`, tone: 'red' }
  return { label: `Sisa ${formatSpan(ticket.dueAt - now)}`, tone: 'soft' }
}
