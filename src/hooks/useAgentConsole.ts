import { useEffect, useReducer } from 'react'
import { AGENT, SAMPLE_CALLERS, SAMPLE_HISTORY, SAMPLE_TICKETS } from '../data/sample'
import { compactDate, formatClock } from '../lib/time'
import type {
  AgentStatus,
  BlockReason,
  CallRecord,
  CallSession,
  GuestAnswers,
  Ticket,
  TicketCategory,
  TicketStatus,
  TimelineEvent,
} from '../types'

/**
 * Agent Console state: availability, the current call (ringing → active →
 * wrap-up), today's call history and the agent's tickets.
 *
 * Incoming calls, recording consent and Core Banking are SIMULATED here.
 * Replace the effects marked "simulated" with Socket.IO / SSE / REST calls.
 */

export const RING_SECONDS = 30
export const WRAP_UP_SECONDS = 30
export const MAX_VERIFY_ATTEMPTS = 3
/** Simulated: how long an available, idle agent waits before a call rings. */
const SIMULATED_RING_DELAY_MS = 20_000
/** Simulated: the caller presses 1 (agree to recording) this long after answering. */
const SIMULATED_CONSENT_DELAY_MS = 5_000
const NOTES_AUTOSAVE_MS = 1_500

export const BLOCK_REASON_LABEL: Record<BlockReason, string> = {
  LOST: 'Hilang',
  STOLEN: 'Dicuri',
  FRAUD: 'Penipuan',
  OTHER: 'Lainnya',
}

export type NewTicket = {
  category: TicketCategory
  subject: string
  publicNote: string
  internalNote: string
}

type State = {
  status: AgentStatus
  statusSince: number
  call: CallSession | null
  callsRung: number
  blockSeq: number
  ticketSeq: number
  history: CallRecord[]
  tickets: Ticket[]
}

type Action =
  | { type: 'setStatus'; status: AgentStatus; at: number }
  | { type: 'ring'; at: number; uuid: string }
  | { type: 'missed'; at: number }
  | { type: 'answer'; at: number }
  | { type: 'reject'; at: number }
  | { type: 'consent'; at: number }
  | { type: 'toggleMute' }
  | { type: 'toggleHold' }
  | { type: 'end'; at: number }
  | { type: 'finishWrapUp'; at: number }
  | { type: 'verify'; answers: GuestAnswers; at: number }
  | { type: 'block'; cardId: string; reason: BlockReason; note: string; at: number }
  | { type: 'reportFraud'; at: number }
  | { type: 'setNotes'; notes: string }
  | { type: 'saveNotes'; at: number }
  | { type: 'createTicket'; ticket: NewTicket; at: number }
  | { type: 'updateTicket'; id: string; status: TicketStatus }
  | { type: 'addTicketNote'; id: string; text: string; visibility: 'public' | 'internal'; at: number }

const digits = (s: string) => s.replace(/\D/g, '')
const words = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

function checkAnswers(given: GuestAnswers, expected: GuestAnswers): string | undefined {
  if (digits(given.phone) !== digits(expected.phone)) return 'Nomor HP tidak cocok'
  if (digits(given.birthDate) !== digits(expected.birthDate)) return 'Tanggal lahir tidak cocok'
  if (words(given.motherName) !== words(expected.motherName)) return 'Nama ibu kandung tidak cocok'
  return undefined
}

function event(at: number, code: string, detail: string, tone: TimelineEvent['tone']): TimelineEvent {
  return { at, code, detail, tone }
}

function withCall(state: State, update: (call: CallSession) => CallSession): State {
  return state.call ? { ...state, call: update(state.call) } : state
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setStatus': {
      if (action.status === state.status) return state
      // A ringing call goes back to its queue position when the agent leaves AVAILABLE.
      const dropRinging = state.call?.phase === 'ringing' && action.status !== 'available'
      return {
        ...state,
        status: action.status,
        statusSince: action.at,
        call: dropRinging ? null : state.call,
      }
    }

    case 'ring': {
      if (state.call || state.status !== 'available') return state
      const caller = SAMPLE_CALLERS[state.callsRung % SAMPLE_CALLERS.length]
      const queuedAt = action.at - caller.queueWaitSeconds * 1000
      const timeline = [
        event(queuedAt, 'CALL_QUEUED', `Masuk antrean ${caller.queue} · posisi ${caller.queuePosition}`, 'orange'),
      ]
      if (caller.mode === 'GUEST') {
        timeline.unshift(event(queuedAt - 2000, 'GUEST_SESSION', 'Token tamu 15 menit diterbitkan', 'purple'))
      }
      return {
        ...state,
        callsRung: state.callsRung + 1,
        call: {
          uuid: action.uuid,
          phase: 'ringing',
          caller,
          ringAt: action.at,
          muted: false,
          onHold: false,
          consent: 'pending',
          timeline,
          attempts: [],
          verified: caller.mode === 'AUTHENTICATED',
          cards: caller.cards.map((card) => ({ ...card })),
          fraudReported: false,
          actionCardPushed: false,
          notes: '',
          ticketIds: [],
        },
      }
    }

    case 'missed': {
      const call = state.call
      if (call?.phase !== 'ringing') return state
      return {
        ...state,
        call: null,
        status: 'away',
        statusSince: action.at,
        history: [
          {
            id: call.uuid,
            at: call.ringAt,
            name: call.caller.mode === 'GUEST' ? 'Tamu' : call.caller.name,
            detail: `${call.caller.maskedPhone} · tidak dijawab`,
            mode: call.caller.mode,
            category: call.caller.category,
            outcome: 'MISSED',
            verification: 'UNVERIFIED',
            durationSeconds: 0,
          },
          ...state.history,
        ],
      }
    }

    case 'reject':
      return state.call?.phase === 'ringing' ? { ...state, call: null } : state

    case 'answer':
      return withCall(state, (call) => {
        if (call.phase !== 'ringing') return call
        const waited = call.caller.queueWaitSeconds + Math.round((action.at - call.ringAt) / 1000)
        return {
          ...call,
          phase: 'active',
          answeredAt: action.at,
          timeline: [
            ...call.timeline,
            event(action.at, 'CALL_ANSWERED', `Dijawab oleh ${AGENT.id} · tunggu ${formatClock(waited)}`, 'teal'),
          ],
        }
      })

    case 'consent':
      return withCall(state, (call) =>
        call.phase === 'active' && call.consent === 'pending'
          ? {
              ...call,
              consent: 'agreed',
              consentAt: action.at,
              timeline: [...call.timeline, event(action.at, 'RECORDING_CONSENT', 'Nasabah setuju (tombol 1)', 'teal')],
            }
          : call,
      )

    case 'toggleMute':
      return withCall(state, (call) => ({ ...call, muted: !call.muted }))

    case 'toggleHold':
      return withCall(state, (call) => ({ ...call, onHold: !call.onHold }))

    case 'verify':
      return withCall(state, (call) => {
        const expected = call.caller.coreBanking
        if (!expected || call.verified || call.attempts.length >= MAX_VERIFY_ATTEMPTS) return call
        const reason = checkAnswers(action.answers, expected)
        const attempts = [...call.attempts, { ok: !reason, reason }]
        const n = attempts.length
        const timeline = [
          ...call.timeline,
          event(action.at, `VERIFY_ATTEMPT ${n}`, reason ? `Gagal · ${reason.toLowerCase()}` : 'Cocok dengan Core Banking', reason ? 'red' : 'teal'),
        ]
        if (!reason) timeline.push(event(action.at, 'GUEST_VERIFIED', 'Aksi protektif terbuka', 'teal'))
        if (reason && n >= MAX_VERIFY_ATTEMPTS) {
          timeline.push(event(action.at, 'VERIFICATION_FAILED', 'Alert dikirim ke Security & Fraud Watchlist', 'red'))
        }
        return { ...call, attempts, verified: !reason, timeline }
      })

    case 'block': {
      const call = state.call
      const card = call?.cards.find((c) => c.id === action.cardId)
      if (!call || !card || card.status === 'BLOCKED' || !call.verified) return state
      const seq = state.blockSeq + 1
      const ref = `BLK-${compactDate(action.at)}-${String(seq).padStart(4, '0')}`
      return {
        ...state,
        blockSeq: seq,
        call: {
          ...call,
          cards: call.cards.map((c) => (c.id === card.id ? { ...c, status: 'BLOCKED', blockRef: ref } : c)),
          lastBlock: { cardId: card.id, cardName: card.name, maskedNumber: card.maskedNumber, reason: action.reason, ref, at: action.at },
          actionCardPushed: true,
          notes: action.note && !call.notes.includes(action.note) ? `${call.notes}${call.notes ? '\n' : ''}${action.note}` : call.notes,
          timeline: [
            ...call.timeline,
            event(action.at, 'CARD_BLOCKED', `${ref} · alasan ${action.reason}`, 'red'),
            event(action.at + 2000, 'ACTION_CARD_PUSHED', 'Kartu aksi tampil di layar nasabah', 'purple'),
          ],
        },
      }
    }

    case 'reportFraud':
      return withCall(state, (call) =>
        call.fraudReported || !call.verified
          ? call
          : {
              ...call,
              fraudReported: true,
              timeline: [...call.timeline, event(action.at, 'FRAUD_REPORTED', 'Supervisor diberi tahu', 'red')],
            },
      )

    case 'setNotes':
      return withCall(state, (call) => ({ ...call, notes: action.notes }))

    case 'saveNotes':
      return withCall(state, (call) => ({ ...call, notesSavedAt: action.at }))

    case 'createTicket': {
      const seq = state.ticketSeq + 1
      const id = `TCK-${seq}`
      const call = state.call
      const notes: Ticket['notes'] = []
      if (action.ticket.publicNote.trim()) notes.push({ at: action.at, text: action.ticket.publicNote.trim(), visibility: 'public' })
      if (action.ticket.internalNote.trim()) notes.push({ at: action.at, text: action.ticket.internalNote.trim(), visibility: 'internal' })
      const ticket: Ticket = {
        id,
        category: action.ticket.category,
        status: 'CREATED',
        subject: action.ticket.subject.trim(),
        customer: call ? call.caller.name : '—',
        callUuid: call?.uuid ?? '—',
        createdAt: action.at,
        notes,
      }
      return {
        ...state,
        ticketSeq: seq,
        tickets: [ticket, ...state.tickets],
        call: call && {
          ...call,
          ticketIds: [...call.ticketIds, id],
          timeline: [...call.timeline, event(action.at, 'TICKET_CREATED', `${id} · ${ticket.category}`, 'orange')],
        },
      }
    }

    case 'updateTicket':
      return { ...state, tickets: state.tickets.map((t) => (t.id === action.id ? { ...t, status: action.status } : t)) }

    case 'addTicketNote':
      return {
        ...state,
        tickets: state.tickets.map((t) =>
          t.id === action.id ? { ...t, notes: [...t.notes, { at: action.at, text: action.text, visibility: action.visibility }] } : t,
        ),
      }

    case 'end': {
      const call = state.call
      if (call?.phase !== 'active') return state
      const caller = call.caller
      const verification: CallRecord['verification'] =
        caller.mode === 'AUTHENTICATED'
          ? 'AUTHENTICATED'
          : call.verified
            ? 'VERIFIED'
            : call.attempts.length >= MAX_VERIFY_ATTEMPTS
              ? 'FAILED'
              : 'UNVERIFIED'
      const record: CallRecord = {
        id: call.uuid,
        at: call.answeredAt ?? call.ringAt,
        name: caller.mode === 'GUEST' ? 'Tamu' : caller.name,
        detail:
          caller.mode === 'GUEST'
            ? `${caller.maskedPhone} · GUEST ${verification === 'VERIFIED' ? 'terverifikasi' : verification === 'FAILED' ? '· verifikasi gagal' : ''}`.trim()
            : `${caller.maskedCif} · Nasabah login`,
        mode: caller.mode,
        category: caller.category,
        outcome: 'COMPLETED',
        verification,
        durationSeconds: Math.round((action.at - (call.answeredAt ?? action.at)) / 1000),
        blockRef: call.lastBlock?.ref,
      }
      return {
        ...state,
        history: [record, ...state.history],
        call: {
          ...call,
          phase: 'wrapUp',
          endedAt: action.at,
          muted: false,
          onHold: false,
          notesSavedAt: call.notes ? action.at : call.notesSavedAt,
          timeline: [
            ...call.timeline,
            event(action.at, 'CALL_ENDED', 'Diakhiri oleh agent', 'gray'),
            event(action.at + 1000, 'WRAP_UP_STARTED', `Buffer ${WRAP_UP_SECONDS} detik`, 'olive'),
          ],
        },
      }
    }

    case 'finishWrapUp':
      return state.call?.phase === 'wrapUp' ? { ...state, call: null, statusSince: action.at } : state
  }
}

function initialState(): State {
  return {
    status: 'available',
    statusSince: Date.now(),
    call: null,
    callsRung: 0,
    blockSeq: 41,
    ticketSeq: 240931,
    history: SAMPLE_HISTORY,
    tickets: SAMPLE_TICKETS,
  }
}

export function useAgentConsole() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState)
  const { status, call } = state
  const phase = call?.phase
  const consent = call?.consent

  // Simulated incoming call while AVAILABLE and idle.
  useEffect(() => {
    if (status !== 'available' || call) return
    const timer = setTimeout(
      () => dispatch({ type: 'ring', at: Date.now(), uuid: crypto.randomUUID() }),
      SIMULATED_RING_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [status, call])

  // Unanswered call: back to its queue position, agent set to AWAY.
  const ringAt = call?.ringAt
  useEffect(() => {
    if (phase !== 'ringing' || ringAt === undefined) return
    const timer = setTimeout(
      () => dispatch({ type: 'missed', at: Date.now() }),
      Math.max(0, ringAt + RING_SECONDS * 1000 - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [phase, ringAt])

  // Simulated "Tombol 1" recording consent.
  useEffect(() => {
    if (phase !== 'active' || consent !== 'pending') return
    const timer = setTimeout(() => dispatch({ type: 'consent', at: Date.now() }), SIMULATED_CONSENT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [phase, consent])

  // Wrap-up buffer, then back to AVAILABLE routing.
  const endedAt = call?.endedAt
  useEffect(() => {
    if (phase !== 'wrapUp' || endedAt === undefined) return
    const timer = setTimeout(
      () => dispatch({ type: 'finishWrapUp', at: Date.now() }),
      Math.max(0, endedAt + WRAP_UP_SECONDS * 1000 - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [phase, endedAt])

  // agent_notes autosave.
  const notes = call?.notes
  useEffect(() => {
    if (!notes) return
    const timer = setTimeout(() => dispatch({ type: 'saveNotes', at: Date.now() }), NOTES_AUTOSAVE_MS)
    return () => clearTimeout(timer)
  }, [notes])

  const now = () => Date.now()
  return {
    state,
    actions: {
      setStatus: (s: AgentStatus) => dispatch({ type: 'setStatus', status: s, at: now() }),
      answer: () => dispatch({ type: 'answer', at: now() }),
      reject: () => dispatch({ type: 'reject', at: now() }),
      toggleMute: () => dispatch({ type: 'toggleMute' }),
      toggleHold: () => dispatch({ type: 'toggleHold' }),
      end: () => dispatch({ type: 'end', at: now() }),
      finishWrapUp: () => dispatch({ type: 'finishWrapUp', at: now() }),
      verify: (answers: GuestAnswers) => dispatch({ type: 'verify', answers, at: now() }),
      block: (cardId: string, reason: BlockReason, note: string) =>
        dispatch({ type: 'block', cardId, reason, note, at: now() }),
      reportFraud: () => dispatch({ type: 'reportFraud', at: now() }),
      setNotes: (text: string) => dispatch({ type: 'setNotes', notes: text }),
      saveNotes: () => dispatch({ type: 'saveNotes', at: now() }),
      createTicket: (ticket: NewTicket) => dispatch({ type: 'createTicket', ticket, at: now() }),
      updateTicket: (id: string, s: TicketStatus) => dispatch({ type: 'updateTicket', id, status: s }),
      addTicketNote: (id: string, text: string, visibility: 'public' | 'internal') =>
        dispatch({ type: 'addTicketNote', id, text, visibility, at: now() }),
    },
  }
}

export type ConsoleActions = ReturnType<typeof useAgentConsole>['actions']
