import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { apiOrigin, currentAuthToken, errorMessage, UserFacingError } from '../api/http'
import { VoiceEngine, type RealtimeSession } from '../lib/backend'
import { categoryLabel, humanize } from '../lib/labels'
import { pushAudioLevels, resetAudioLevels } from './useAudioLevels'
import { request, timeline, toTicket, type Availability, type Blocked, type CallEvent, type Card, type CustomerDto, type Incoming, type Page, type Session, type Staff, type StaffCall, type TicketDto } from '../lib/staffApi'
import type { AgentStatus, BlockReason, CallRecord, CallSession, DebitCard, GuestAnswers, TicketCategory, TicketStatus } from '../types'

export const RING_SECONDS = 30
export const WRAP_UP_SECONDS = 30
export const MAX_VERIFY_ATTEMPTS = 3
export const BLOCK_REASON_LABEL: Record<BlockReason, string> = {
  LOST: 'Hilang', STOLEN: 'Dicuri', FRAUD: 'Penipuan', OTHER: 'Lainnya',
}
export type NewTicket = { category: TicketCategory; subject: string; publicNote: string; internalNote: string }

const verified = (call: StaffCall) => call.verificationStatus === 'LOGGED_IN' || call.verificationStatus === 'VERIFIED'
const statusFor = (availability: Availability): AgentStatus =>
  availability === 'AWAY' ? 'away' : availability === 'OFFLINE' ? 'offline' : 'available'
const time = (date: string | null) => date ? Date.parse(date) : undefined
const initialsOf = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
/** The app's call context as one line, e.g. "Transaksi QRIS · Failed · Ref. TX-20261207-991 · Kartu •••• 4321". */
function contextDetail(context: Incoming['context']) {
  if (!context) return ''
  return [
    context.txType && `Transaksi ${context.txType}`,
    context.txStatus && humanize(context.txStatus),
    context.txRef && `Ref. ${context.txRef}`,
    context.cardLast4 && `Kartu •••• ${context.cardLast4}`,
  ]
    .filter(Boolean)
    .join(' · ')
}
const nameFor = (call: StaffCall, customer?: Incoming['customer']) =>
  customer?.fullName ?? call.guestName ?? (call.callerType === 'GUEST' ? 'Tamu' : 'Nasabah wondr')
const CARD_TYPE_LABEL: Partial<Record<string, string>> = {
  DEBIT: 'Kartu debit',
  CREDIT: 'Kartu kredit',
}

const cardFor = (card: Card): DebitCard => ({
  id: String(card.id),
  name: CARD_TYPE_LABEL[card.cardType] ?? card.cardType,
  maskedNumber: card.maskedNumber,
  art: 'orange',
  status: card.status === 'BLOCKED' ? 'BLOCKED' : 'ACTIVE',
})

function callFor(call: StaffCall, incoming?: Incoming): CallSession {
  const name = nameFor(call, incoming?.customer)
  const emergency = incoming?.priority ?? ['BLOCK_CARD', 'FRAUD_REPORT'].includes(call.callReason)
  return {
    uuid: call.uuid, phase: call.status === 'RINGING' ? 'ringing' : call.status === 'ONGOING' ? 'active' : 'wrapUp',
    caller: {
      name, initials: initialsOf(name),
      mode: call.callerType, category: call.callReason, emergency,
      maskedPhone: incoming?.customer?.phone ?? call.guestPhone ?? '—',
      maskedCif: incoming?.customer?.cif ? `•••• ${incoming.customer.cif.slice(-4)}` : undefined,
      queue: emergency ? 'Darurat' : 'Standar',
      queueWaitSeconds: Math.max(0, Math.floor(((time(incoming?.ringExpiresAt ?? null) ?? Date.now()) - (incoming ? RING_SECONDS * 1000 : 0) - Date.parse(call.queuedAt)) / 1000)),
      complaint: contextDetail(incoming?.context),
      cards: [], openTicketIds: [],
    },
    ringAt: (time(incoming?.ringExpiresAt ?? null) ?? Date.now() + RING_SECONDS * 1000) - RING_SECONDS * 1000,
    answeredAt: time(call.answeredAt), endedAt: time(call.endedAt), verified: verified(call),
    muted: false, onHold: false, consent: 'pending', timeline: [], cards: [],
    attempts: Array.from({ length: call.failedVerifications }, () => ({ ok: false })),
    fraudReported: false, actionCardPushed: false, notes: call.agentNotes ?? '', ticketIds: [],
  }
}

function recordFor(call: StaffCall): CallRecord {
  return {
    id: call.uuid, at: Date.parse(call.queuedAt), name: nameFor(call), detail: categoryLabel(call.callReason),
    mode: call.callerType, category: call.callReason, outcome: call.status === 'ENDED' ? 'COMPLETED' : 'MISSED',
    verification: call.verificationStatus === 'LOGGED_IN' ? 'AUTHENTICATED' : call.verificationStatus,
    durationSeconds: call.durationSec ?? 0,
  }
}

export function useAgentConsole(session: Session) {
  const [availability, setAvailability] = useState(session.staff.agent?.availability ?? 'OFFLINE')
  const [statusSince, setStatusSince] = useState(time(session.staff.agent?.statusChangedAt ?? null) ?? Date.now())
  const [call, setCall] = useState<CallSession | null>(null)
  const [history, setHistory] = useState<CallRecord[]>([])
  const [tickets, setTickets] = useState<ReturnType<typeof toTicket>[]>([])
  const [error, setError] = useState<string | null>(null)
  const [audioReady, setAudioReady] = useState(false)
  const current = useRef<CallSession | null>(null)
  const voice = useRef<VoiceEngine | null>(null)
  const pending = useRef(new Set<string>())
  const token = session.token

  function updateCall(next: CallSession | null) {
    current.current = next
    setCall(next)
  }
  function patchCall(uuid: string, patch: Partial<CallSession>) {
    const active = current.current
    if (active?.uuid === uuid) updateCall({ ...active, ...patch })
  }
  function setAgent(next: Availability, changedAt: string) {
    setAvailability(next)
    setStatusSince(Date.parse(changedAt))
    if (next === 'AVAILABLE' && current.current?.phase === 'wrapUp') updateCall(null)
  }
  async function loadHistory() {
    const data = await request<Page<StaffCall>>('/api/calls?pageSize=100', token)
    setHistory(data.items.filter((item) => item.agentId === session.staff.id && ['ENDED', 'MISSED', 'FAILED', 'CANCELLED'].includes(item.status)).map(recordFor))
    return data.items
  }
  async function loadTickets() {
    const data = await request<Page<TicketDto>>('/api/tickets?pageSize=100', token)
    setTickets((old) => data.items.map((item) => ({
      ...toTicket(item), notes: old.find((ticket) => ticket.id === item.ticketNumber)?.notes ?? [],
    })))
  }
  /**
   * A verified guest is linked to a customer (`customerId`). The call carries no name or phone for it,
   * so look the customer up by the phone that matched Core Banking and take their name and number.
   * Best effort: if it fails, the call keeps showing the guest's own details.
   */
  async function identifyGuest(dto: StaffCall, phone: string | null) {
    const active = current.current
    const digits = phone?.replace(/\D/g, '')
    if (!active || active.uuid !== dto.uuid || active.caller.identified) return
    if (dto.callerType !== 'GUEST' || !verified(dto) || dto.customerId === null || !digits) return
    try {
      const page = await request<Page<CustomerDto>>(`/api/customers?q=${encodeURIComponent(digits)}&pageSize=20`, token)
      const customer = page.items.find((item) => item.id === dto.customerId)
      const latest = current.current
      if (!customer || latest?.uuid !== dto.uuid || latest.caller.identified) return
      patchCall(dto.uuid, {
        caller: {
          ...latest.caller,
          identified: true,
          guestName: latest.caller.name,
          name: customer.fullName,
          initials: initialsOf(customer.fullName),
          maskedPhone: customer.phone ?? digits,
          maskedCif: `•••• ${customer.cif.slice(-4)}`,
        },
      })
    } catch {
      // Keep the guest's details.
    }
  }
  async function loadCallerCards(uuid: string, route: string) {
    patchCall(uuid, { cards: [], cardsLoadStatus: 'loading' })
    try {
      const cards = await request<Card[]>(`${route}/cards`, token)
      patchCall(uuid, { cards: cards.map(cardFor), cardsLoadStatus: 'ready' })
    } catch {
      patchCall(uuid, { cardsLoadStatus: 'error' })
    }
  }
  async function loadCallDetails(dto: StaffCall, verifiedPhone = dto.guestPhone) {
    const route = `/api/calls/${encodeURIComponent(dto.uuid)}`
    void identifyGuest(dto, verifiedPhone)
    const results = await Promise.allSettled([
      request<CallEvent[]>(`${route}/events`, token),
      verified(dto) && dto.status === 'ONGOING' ? loadCallerCards(dto.uuid, route) : Promise.resolve(),
      request<Page<TicketDto>>(`/api/tickets?pageSize=100&callUuid=${encodeURIComponent(dto.uuid)}`, token),
    ] as const)
    const [events, , linkedTickets] = results
    if (events.status === 'fulfilled') {
      const consent = events.value.findLast((event) => event.type === 'RECORDING_CONSENT_GIVEN' || event.type === 'RECORDING_CONSENT_DECLINED')
      patchCall(dto.uuid, {
        timeline: events.value.map(timeline),
        ...(consent ? { consent: consent.type.endsWith('GIVEN') ? 'agreed' : 'declined', consentAt: Date.parse(consent.occurredAt) } : {}),
        fraudReported: events.value.some((event) => event.type === 'FRAUD_REPORTED'),
      })
    }
    if (linkedTickets.status === 'fulfilled' && current.current?.uuid === dto.uuid) {
      const related = linkedTickets.value.items.map(toTicket)
      patchCall(dto.uuid, { ticketIds: related.map((ticket) => ticket.id) })
      setTickets((old) => [...old, ...related.filter((ticket) => !old.some((item) => item.id === ticket.id))])
    }
    const failed = results.find((result) => result.status === 'rejected')
    if (failed?.status === 'rejected') throw failed.reason
  }
  function onCallState(dto: StaffCall) {
    const active = current.current
    if (active?.uuid !== dto.uuid) return
    if (dto.status === 'RINGING' || (active.phase === 'ringing' && dto.status === 'ONGOING')) return
    if (dto.status === 'QUEUED' || ['CANCELLED', 'MISSED', 'FAILED'].includes(dto.status)) {
      voice.current?.stopAll()
      setAudioReady(false)
      updateCall(null)
      void run('history', loadHistory)
      return
    }
    if (dto.status === 'ENDED') {
      voice.current?.stopAll()
      setAudioReady(false)
      void run('history', loadHistory)
    }
    patchCall(dto.uuid, {
      phase: dto.status === 'ENDED' ? 'wrapUp' : 'active', answeredAt: time(dto.answeredAt),
      endedAt: time(dto.endedAt), verified: verified(dto),
      quality: dto.candidateType ?? undefined,
      ...(dto.agentNotes === active.notes && dto.agentNotes ? { notesSavedAt: Date.now() } : {}),
    })
    void run('details', () => loadCallDetails(dto))
  }
  async function run(key: string, task: () => Promise<unknown>): Promise<boolean> {
    if (pending.current.has(key)) return false
    pending.current.add(key)
    try {
      await task()
      return true
    } catch (cause) {
      setError(errorMessage(cause))
      return false
    } finally {
      pending.current.delete(key)
    }
  }
  async function attachVoice(uuid: string, realtime: RealtimeSession) {
    const engine = voice.current ?? new VoiceEngine({
      onLog: () => {},
      onLevels: pushAudioLevels,
    })
    voice.current = engine
    resetAudioLevels()
    setAudioReady(false)
    await engine.connectCallSocket(apiOrigin(), realtime, (socket) => {
      socket.on('call_state', onCallState)
      socket.on('disconnect', () => setAudioReady(false))
      socket.on('consent_recorded', ({ decision }: { decision: 'GIVEN' | 'DECLINED' }) => {
        patchCall(uuid, { consent: decision === 'GIVEN' ? 'agreed' : 'declined', consentAt: Date.now() })
      })
    })
    if (current.current?.uuid !== uuid || current.current.phase !== 'active') return
    await engine.startMedia(realtime, 'all')
    if (current.current?.uuid === uuid && current.current.phase === 'active' && voice.current === engine) {
      patchCall(uuid, { muted: false, onHold: false })
      setAudioReady(true)
    }
  }

  useEffect(() => {
    let disposed = false
    // auth as a callback: every reconnect sends the newest access token, not the one from login.
    const socket = io(apiOrigin(), {
      path: '/ws/signaling',
      auth: (send) => send({ token: currentAuthToken() ?? token }),
      transports: ['websocket'],
    })
    socket.on('agent_state', (data: { availability: Availability; statusChangedAt: string }) => setAgent(data.availability, data.statusChangedAt))
    socket.on('incoming_call', (incoming: Incoming) => {
      if (!current.current || current.current.phase === 'wrapUp' || current.current.uuid === incoming.call.uuid) {
        updateCall(callFor(incoming.call, incoming))
      }
    })
    socket.on('call_state', onCallState)
    socket.on('connect_error', () => setError('Koneksi ke server panggilan terputus. Sistem sedang mencoba menyambung kembali, tunggu sebentar.'))
    socket.on('connect', () => {
      void run('recover', async () => {
        const page = await request<Page<StaffCall>>('/api/calls?status=ONGOING&pageSize=100', token)
        const active = page.items.find((item) => item.agentId === session.staff.id)
        if (!disposed && active && !current.current) {
          updateCall(callFor(active))
          await loadCallDetails(active)
        }
      })
    })
    void run('history', loadHistory)
    void run('tickets', loadTickets)
    return () => {
      disposed = true
      socket.disconnect()
      voice.current?.stopAll()
    }
    // The socket and authenticated requests are scoped to this login.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, session.staff.id])

  function callAction(operation: (active: CallSession, route: string) => Promise<unknown>) {
    const active = current.current
    if (!active) return Promise.resolve(false)
    return run('call-action', () => operation(active, `/api/calls/${encodeURIComponent(active.uuid)}`))
  }
  async function updateAvailability(next: AgentStatus) {
    const staff = await request<Staff>('/api/staff/me/availability', token, 'PUT', { availability: next.toUpperCase() })
    if (staff.agent) setAgent(staff.agent.availability, staff.agent.statusChangedAt)
  }
  function mergeTicket(dto: TicketDto) {
    const ticket = toTicket(dto)
    setTickets((old) => old.some((item) => item.id === ticket.id)
      ? old.map((item) => item.id === ticket.id ? ticket : item)
      : [ticket, ...old])
  }

  const actions = {
    setStatus: (next: AgentStatus) => run('availability', () => updateAvailability(next)),
    answer: () => callAction(async (active, route) => {
      const dto = await request<StaffCall & { session: RealtimeSession }>(`${route}/answer`, token, 'POST')
      updateCall({ ...active, phase: 'active', answeredAt: time(dto.answeredAt), verified: verified(dto) })
      await Promise.all([run('audio', () => attachVoice(active.uuid, dto.session)), run('details', () => loadCallDetails(dto))])
    }),
    reject: () => callAction(async (active, route) => {
      await request(`${route}/reject`, token, 'POST')
      if (current.current?.uuid === active.uuid) updateCall(null)
    }),
    reconnectAudio: () => callAction(async (active, route) => {
      const data = await request<{ session: RealtimeSession }>(`${route}/session`, token, 'POST')
      await attachVoice(active.uuid, data.session)
    }),
    toggleHold: () => run('hold', async () => {
      const active = current.current
      const engine = voice.current
      if (!active || active.phase !== 'active' || !engine || !audioReady) return
      const onHold = await engine.toggleHold()
      if (voice.current === engine && current.current?.phase === 'active') patchCall(active.uuid, { onHold })
    }),
    toggleMute: () => {
      if (current.current && voice.current && audioReady) patchCall(current.current.uuid, { muted: voice.current.toggleMute() })
    },
    end: () => callAction(async (active, route) => {
      onCallState(await request<StaffCall>(`${route}/end`, token, 'POST', { notes: active.notes }))
    }),
    finishWrapUp: () => run('availability', () => updateAvailability('available')),
    verify: (answers: GuestAnswers) => callAction(async (active, route) => {
      const match = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(answers.birthDate.trim())
      const birthDate = match ? `${match[3]}-${match[2]}-${match[1]}` : answers.birthDate.trim()
      const result = await request<{ match: boolean; attemptsLeft: number }>(`${route}/verify`, token, 'POST', {
        phone: answers.phone.replace(/\D/g, ''), birthDate, motherMaidenName: answers.motherName.trim(),
      })
      patchCall(active.uuid, { verified: result.match, cardsLoadStatus: result.match ? 'loading' : undefined, attempts: [...active.attempts, { ok: result.match, reason: result.match ? undefined : 'Data verifikasi tidak cocok.' }] })
      try {
        const dto = await request<StaffCall>(route, token)
        await loadCallDetails(dto, result.match ? answers.phone : dto.guestPhone)
      } catch (error) {
        if (current.current?.uuid === active.uuid && current.current.cardsLoadStatus === 'loading') {
          patchCall(active.uuid, { cardsLoadStatus: 'error' })
        }
        throw error
      }
    }),
    block: (cardId: string, reason: BlockReason) => callAction(async (active, route) => {
      const card = active.cards.find((item) => item.id === cardId)
      if (!card) throw new UserFacingError('Kartu tidak ditemukan di data nasabah ini. Muat ulang daftar kartu, lalu coba lagi.')
      const result = await request<Blocked>(`${route}/cards/${encodeURIComponent(cardId)}/block`, token, 'POST', { reason })
      patchCall(active.uuid, {
        lastBlock: { cardId, cardName: card.name, maskedNumber: card.maskedNumber, reason, ref: result.blockRef, at: Date.parse(result.blockedAt) },
        cards: (current.current?.cards ?? []).map((item) => item.id === cardId ? { ...item, status: 'BLOCKED', blockRef: result.blockRef } : item),
      })
    }),
    reportFraud: (summary: string) => callAction(async (active, route) => {
      await request(`${route}/fraud-report`, token, 'POST', { summary })
      patchCall(active.uuid, { fraudReported: true })
    }),
    setNotes: (notes: string) => {
      if (current.current) patchCall(current.current.uuid, { notes })
    },
    saveNotes: () => callAction(async (active, route) => {
      await request(`${route}/notes`, token, 'PUT', { notes: active.notes })
      patchCall(active.uuid, { notesSavedAt: Date.now() })
    }),
    createTicket: (ticket: NewTicket) => callAction(async (active) => {
      const created = await request<TicketDto>('/api/tickets', token, 'POST', {
        callUuid: active.uuid, category: ticket.category, subject: ticket.subject,
        description: ticket.internalNote.trim() || ticket.subject, contactPhone: active.caller.mode === 'GUEST' && active.caller.maskedPhone !== '—' ? active.caller.maskedPhone : undefined,
      })
      mergeTicket(created)
      patchCall(active.uuid, { ticketIds: [...active.ticketIds, created.ticketNumber] })
      if (ticket.publicNote.trim()) {
        const saved = await run('ticket-note', async () => mergeTicket(await request<TicketDto>(`/api/tickets/${encodeURIComponent(created.ticketNumber)}/notes`, token, 'POST', { message: ticket.publicNote, isPublic: true })))
        if (!saved) setError(`Tiket ${created.ticketNumber} sudah dibuat. Catatan publik belum tersimpan.`)
      }
    }),
    openTicket: (id: string) => run(`ticket:${id}`, async () => mergeTicket(await request<TicketDto>(`/api/tickets/${encodeURIComponent(id)}`, token))),
    updateTicket: async (id: string, expectedStatus: TicketStatus, status: TicketStatus, details?: { message?: string; resolutionNotes?: string }) => {
      let saved = false
      await run(`ticket:${id}`, async () => {
        const route = `/api/tickets/${encodeURIComponent(id)}`
        const latest = await request<TicketDto>(route, token)
        if (latest.assignedTo && latest.assignedTo.id !== session.staff.id) {
          mergeTicket(latest)
          setError(`Tiket ${id} ditangani oleh ${latest.assignedTo.fullName}. Anda tidak dapat mengubah statusnya.`)
          return
        }
        if (latest.status !== expectedStatus) {
          mergeTicket(latest)
          setError(`Status tiket ${id} sudah berubah. Periksa status terbaru sebelum menyimpan kembali.`)
          return
        }
        mergeTicket(await request<TicketDto>(route, token, 'PATCH', { status, ...details }))
        saved = true
      })
      return saved
    },
    addTicketNote: (id: string, text: string, visibility: 'public' | 'internal') => run(`ticket:${id}`, async () => mergeTicket(await request<TicketDto>(`/api/tickets/${encodeURIComponent(id)}/notes`, token, 'POST', { message: text, isPublic: visibility === 'public' }))),
  }
  return { state: { call, history, tickets, status: statusFor(availability), statusSince }, actions, error, clearError: () => setError(null), audioReady }
}

export type ConsoleActions = ReturnType<typeof useAgentConsole>['actions']
