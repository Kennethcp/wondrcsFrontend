import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useStore } from 'zustand'
import { createAgentWorkspaceStore } from '../stores/agentWorkspaceStore'
import { useCallLocationsStore } from '../stores/callLocationsStore'
import { listRecentCalls } from '../api/endpoints'
import { apiOrigin, currentAuthToken, errorMessage, resolveApiPath, UserFacingError } from '../api/http'
import { isHistoryCall, toCallRecord } from '../api/mappers'
import { VoiceEngine, type RealtimeSession } from '../utilities/audio/backend'
import { humanize } from '../utilities/labels'
import { toCallLocation } from '../utilities/location'
import { initialsOf } from '../utilities/people'
import { ticketFilterStatuses, type TicketScope } from '../utilities/tickets'
import { pushAudioLevels, resetAudioLevels } from './useAudioLevels'
import { useResource } from './useResource'
import { request, timeline, toAgentTicket, type Availability, type Blocked, type CallEvent, type Card, type CustomerDto, type Incoming, type Page, type Session, type Staff, type StaffCall, type TicketDto } from '../utilities/api/staffApi'
import type { AgentStatus, BlockReason, CallRecord, CallSession, DebitCard, GuestAnswers, TicketCategory, TicketStatus, TransactionCheck, TransactionDecision, TransactionQuery, VerifyAttempt } from '../types'

export const RING_SECONDS = 30
export const WRAP_UP_SECONDS = 30
export const MAX_VERIFY_ATTEMPTS = 3
export const BLOCK_REASON_LABEL: Record<BlockReason, string> = {
  LOST: 'Hilang', STOLEN: 'Dicuri', FRAUD: 'Penipuan', OTHER: 'Lainnya',
}
export type NewTicket = { category: TicketCategory; subject: string; publicNote: string; internalNote: string }

const verified = (call: Pick<StaffCall, 'verificationStatus'>) => call.verificationStatus === 'LOGGED_IN' || call.verificationStatus === 'VERIFIED'
/** Cards and fraud reports: a guest also needs the transaction check, otherwise the server answers 409. */
const protectiveOpen = (call: CallSession) => call.verified && (call.caller.mode !== 'GUEST' || call.transactionCheckPassed)
/** The attempts with failures added up to the server's count, which identity and transaction checks share. */
function withFailures(attempts: VerifyAttempt[], failures: number): VerifyAttempt[] {
  const missing = Math.max(0, failures - attempts.filter((item) => !item.ok).length)
  return [...attempts, ...Array.from({ length: missing }, () => ({ ok: false }))]
}
const statusFor = (availability: Availability): AgentStatus =>
  availability === 'AWAY' ? 'away' : availability === 'OFFLINE' ? 'offline' : 'available'
const time = (date: string | null) => date ? Date.parse(date) : undefined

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
const nameFor = (call: StaffCall, customer?: { fullName: string } | null) =>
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
  // A verified guest is filled in by identifyGuest, which also keeps the name they called with.
  const customer = incoming?.customer ?? (call.callerType === 'GUEST' ? null : call.customer)
  const name = nameFor(call, customer)
  const emergency = incoming?.priority ?? ['BLOCK_CARD', 'FRAUD_REPORT'].includes(call.callReason)
  return {
    uuid: call.uuid, phase: call.status === 'RINGING' ? 'ringing' : call.status === 'ONGOING' ? 'active' : 'wrapUp',
    caller: {
      name, initials: initialsOf(name, 'first-two'),
      mode: call.callerType, category: call.callReason, emergency,
      maskedPhone: customer?.phone ?? call.guestPhone ?? '—',
      maskedCif: customer?.cif ? `•••• ${customer.cif.slice(-4)}` : undefined,
      queue: emergency ? 'Darurat' : 'Standar',
      queueWaitSeconds: Math.max(0, Math.floor(((time(incoming?.ringExpiresAt ?? null) ?? Date.now()) - (incoming ? RING_SECONDS * 1000 : 0) - Date.parse(call.queuedAt)) / 1000)),
      complaint: contextDetail(incoming?.context),
      cards: [], openTicketIds: [],
    },
    ringAt: (time(incoming?.ringExpiresAt ?? null) ?? Date.now() + RING_SECONDS * 1000) - RING_SECONDS * 1000,
    answeredAt: time(call.answeredAt), endedAt: time(call.endedAt), verified: verified(call),
    transactionCheckPassed: call.transactionCheckPassed ?? false,
    muted: false, onHold: Boolean(call.onHoldSince), consent: 'pending', timeline: [], cards: [],
    attempts: withFailures([], call.failedVerifications),
    fraudReported: false, actionCardPushed: false, notes: call.agentNotes ?? '', ticketIds: [],
  }
}

export function useAgentConsole(session: Session, ticketsNeeded = true, now = Date.now(), ticketFilter: TicketScope = 'mine', ticketPage = 1, ticketQuery = '') {
  const [workspace] = useState(() => createAgentWorkspaceStore(session.staff))
  const availability = useStore(workspace, (state) => state.availability)
  const statusSince = useStore(workspace, (state) => state.statusSince)
  const call = useStore(workspace, (state) => state.call)
  const audioReady = useStore(workspace, (state) => state.audioReady)
  const { setCall: updateCall, patchCall, setAgent, setAudioReady } = workspace.getState()
  const currentCall = () => workspace.getState().call
  const agentId = session.staff.id
  const dayStart = new Date(now).setHours(0, 0, 0, 0)
  // Read only today's call statistics, allowing a short queue-time overlap across midnight.
  const summarySince = dayStart - 3_600_000
  const recent = useResource(`agent-recent-history-${agentId}-${dayStart}`, async (signal) => {
    const result = await listRecentCalls(
      signal,
      (item) => item.agentId === agentId && isHistoryCall(item),
      { limit: 0, pageSize: 100, includeSince: summarySince },
    )
    signal.throwIfAborted()
    return { records: result.calls.map((item) => toCallRecord(item)), complete: result.complete, total: result.total }
  })
  const source = recent.data
  const historyResource = recent
  const refreshHistory = useEffectEvent(() => recent.reload())
  // Terminal server events may arrive while paginated history is still loading.
  const [historyUpdates, setHistoryUpdates] = useState<{ agentId: number; records: Map<string, CallRecord> }>(() => ({ agentId, records: new Map() }))
  const history = useMemo(() => {
    const records = new Map(source?.records.map((item) => [item.id, item]))
    if (historyUpdates.agentId === agentId) {
      historyUpdates.records.forEach((record, id) => records.set(id, record))
    }
    return [...records.values()].sort((a, b) => b.at - a.at)
  }, [agentId, source?.records, historyUpdates])
  const [tickets, setTickets] = useState<ReturnType<typeof toAgentTicket>[]>([])
  const [ticketListing, setTicketListing] = useState<{ key: string; ids: string[]; total: number; page: number; pageSize: number }>()
  // The Ticket page shows 6 at a time; Beranda ("mine") counts today's tickets from one larger page.
  const ticketPageSize = ticketFilter === 'mine' ? 15 : 6
  // Without the page: the current page stays on screen until the next one has loaded.
  const ticketListKey = `${agentId}:${ticketFilter}:${ticketQuery}`
  const ticketResource = useResource(ticketsNeeded ? `${ticketListKey}:${ticketPage}` : null, loadTickets)
  const ticketsLoading = ticketResource.loading
  const ticketList = ticketListing?.key === ticketListKey ? ticketListing : undefined
  const ticketPageItems = (ticketList?.ids ?? []).flatMap((id) => {
    const ticket = tickets.find((item) => item.id === id)
    // Leaves the list as soon as its detail shows that a Supervisor moved it to someone else.
    if (!ticket) return []
    const ownUnassigned = (ticketFilter === 'open' || (ticketFilter === 'CREATED' && ticket.status === 'CREATED')) &&
      ticket.assignedTo === null && ticket.createdBy === agentId
    return ticketFilter === 'all' || ticket.assignedTo === undefined || ticket.assignedTo?.id === agentId || ownUnassigned
      ? [ticket]
      : []
  })
  const [pendingActions, setPendingActions] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [error, setError] = useState<string | null>(null)
  const voice = useRef<VoiceEngine | null>(null)
  const pending = useRef(new Set<string>())
  const token = session.token

  function recordHistory(dto: StaffCall) {
    if (dto.agentId !== agentId || !isHistoryCall(dto)) return
    const active = currentCall()
    const record = toCallRecord(dto, active?.uuid === dto.uuid ? active.caller.name : undefined)
    setHistoryUpdates((previous) => {
      const records = new Map(previous.agentId === agentId ? previous.records : [])
      const existing = records.get(record.id)
      // The duplicate terminal event from the other socket must not discard the known caller name.
      records.set(record.id, { ...record, name: active?.uuid === dto.uuid ? record.name : existing?.name ?? record.name })
      return { agentId, records }
    })
  }
  /** Every ticket for this query that is assigned to the agent, or that they created and nobody has taken yet. */
  async function collectOwnTickets(query: URLSearchParams, signal: AbortSignal) {
    const pageSize = 100
    const own: TicketDto[] = []
    query.set('pageSize', String(pageSize))
    for (let page = 1; !signal.aborted; page++) {
      query.set('page', String(page))
      const result = await request<Page<TicketDto>>(`/api/tickets?${query}`, token, 'GET', undefined, signal)
      // With assignedTo=me the server has already picked the agent's tickets.
      own.push(...result.items.filter((item) => query.has('assignedTo') || item.assignedTo?.id === agentId || (item.assignedTo === null && item.createdBy === agentId)))
      if (page * pageSize >= result.total || result.items.length === 0) break
    }
    return own
  }
  /** "Dibuat" and "Terbuka": the API cannot combine assignee and creator, so collect both here before paginating. */
  async function loadOwnTickets(query: URLSearchParams, signal: AbortSignal) {
    const queries = [query]
    if (ticketFilter === 'open') {
      const unassigned = new URLSearchParams(query)
      query.set('assignedTo', 'me')
      unassigned.set('unassigned', 'true')
      queries.push(unassigned)
    }
    const found = (await Promise.all(queries.map((item) => collectOwnTickets(item, signal)))).flat()
    if (ticketFilter === 'open') found.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    const matching = [...new Map(found.map((item) => [item.ticketNumber, item])).values()]
    const total = matching.length
    const page = Math.min(ticketPage, Math.max(1, Math.ceil(total / ticketPageSize)))
    const offset = (page - 1) * ticketPageSize
    return { items: matching.slice(offset, offset + ticketPageSize), total, page, pageSize: ticketPageSize }
  }

  async function loadTickets(signal: AbortSignal) {
    try {
      const query = new URLSearchParams({ page: String(ticketPage), pageSize: String(ticketPageSize) })
      const ownTickets = ticketFilter === 'open' || ticketFilter === 'CREATED'
      if (ticketFilter !== 'all' && !ownTickets) query.set('assignedTo', 'me')
      if (ticketQuery) query.set('q', ticketQuery)
      for (const status of ticketFilterStatuses(ticketFilter) ?? []) query.append('status', status)
      const data = ownTickets
        ? await loadOwnTickets(query, signal)
        : await request<Page<TicketDto> & { page?: number; pageSize?: number }>(`/api/tickets?${query}`, token, 'GET', undefined, signal)
      if (signal.aborted) return
      setTickets((old) => {
        const records = new Map(old.map((ticket) => [ticket.id, ticket]))
        for (const item of data.items) {
          records.set(item.ticketNumber, { ...toAgentTicket(item), notes: records.get(item.ticketNumber)?.notes ?? [] })
        }
        return [...records.values()]
      })
      setTicketListing({ key: ticketListKey, ids: data.items.map((item) => item.ticketNumber), total: data.total, page: data.page ?? ticketPage, pageSize: data.pageSize ?? ticketPageSize })
    } catch (cause) {
      if (!signal.aborted) setError(errorMessage(cause))
      throw cause
    }
  }
  /**
   * A verified guest is linked to a customer: show that customer's name and number. When the call does
   * not carry the customer, look them up by the phone that matched Core Banking.
   * Best effort: if it fails, the call keeps showing the guest's own details.
   */
  async function identifyGuest(dto: StaffCall, phone: string | null) {
    const active = currentCall()
    const digits = phone?.replace(/\D/g, '')
    if (!active || active.uuid !== dto.uuid || active.caller.identified) return
    if (dto.callerType !== 'GUEST' || !verified(dto) || dto.customerId === null) return
    if (!dto.customer && !digits) return
    try {
      const customer = dto.customer ?? (await request<Page<CustomerDto>>(`/api/customers?q=${encodeURIComponent(digits!)}&pageSize=20`, token))
        .items.find((item) => item.id === dto.customerId)
      const latest = currentCall()
      if (!customer || latest?.uuid !== dto.uuid || latest.caller.identified) return
      patchCall(dto.uuid, {
        caller: {
          ...latest.caller,
          identified: true,
          guestName: latest.caller.name,
          name: customer.fullName,
          initials: initialsOf(customer.fullName, 'first-two'),
          maskedPhone: customer.phone ?? digits ?? latest.caller.maskedPhone,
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
  async function loadTimeline(uuid: string, route: string) {
    const events = await request<CallEvent[]>(`${route}/events`, token)
    const consent = events.findLast((event) => event.type === 'RECORDING_CONSENT_GIVEN' || event.type === 'RECORDING_CONSENT_DECLINED')
    patchCall(uuid, {
      timeline: events.map(timeline),
      ...(consent ? { consent: consent.type.endsWith('GIVEN') ? 'agreed' : 'declined', consentAt: Date.parse(consent.occurredAt) } : {}),
      fraudReported: events.some((event) => event.type === 'FRAUD_REPORTED'),
    })
  }
  async function loadCallDetails(dto: StaffCall, verifiedPhone = dto.guestPhone) {
    const req = { params: { uuid: dto.uuid } }
    const route = resolveApiPath('/api/calls/:uuid', req.params)
    const active = currentCall()
    const results = await Promise.allSettled([
      loadTimeline(dto.uuid, route),
      active?.uuid === dto.uuid && protectiveOpen(active) && dto.status === 'ONGOING' ? loadCallerCards(dto.uuid, route) : Promise.resolve(),
      request<Page<TicketDto>>(`/api/tickets?pageSize=100&callUuid=${encodeURIComponent(dto.uuid)}`, token),
      identifyGuest(dto, verifiedPhone),
    ] as const)
    const [, , linkedTickets] = results
    if (linkedTickets.status === 'fulfilled' && currentCall()?.uuid === dto.uuid) {
      const related = linkedTickets.value.items.map(toAgentTicket)
      patchCall(dto.uuid, { ticketIds: related.map((ticket) => ticket.id) })
      setTickets((old) => [...old, ...related.filter((ticket) => !old.some((item) => item.id === ticket.id))])
    }
    const failed = results.find((result) => result.status === 'rejected')
    if (failed?.status === 'rejected') throw failed.reason
  }
  function onCallState(dto: StaffCall) {
    recordHistory(dto)
    const active = currentCall()
    if (active?.uuid !== dto.uuid) return
    if (dto.status === 'RINGING' || (active.phase === 'ringing' && dto.status === 'ONGOING')) return
    if (dto.status === 'QUEUED' || ['CANCELLED', 'MISSED', 'FAILED'].includes(dto.status)) {
      voice.current?.stopAll()
      setAudioReady(false)
      updateCall(null)
      return
    }
    if (dto.status === 'ENDED') {
      voice.current?.stopAll()
      setAudioReady(false)
    }
    patchCall(dto.uuid, {
      phase: dto.status === 'ENDED' ? 'wrapUp' : 'active', answeredAt: time(dto.answeredAt),
      endedAt: time(dto.endedAt), verified: verified(dto),
      transactionCheckPassed: dto.transactionCheckPassed ?? active.transactionCheckPassed,
      attempts: withFailures(active.attempts, dto.failedVerifications),
      quality: dto.candidateType ?? undefined,
      ...(dto.agentNotes === active.notes && dto.agentNotes ? { notesSavedAt: Date.now() } : {}),
    })
    void run('details', () => loadCallDetails(dto))
  }
  async function run(key: string, task: () => Promise<unknown>, action = key): Promise<boolean> {
    if (pending.current.has(key)) return false
    pending.current.add(key)
    setPendingActions((previous) => new Map(previous).set(key, action))
    try {
      await task()
      return true
    } catch (cause) {
      setError(errorMessage(cause))
      return false
    } finally {
      pending.current.delete(key)
      setPendingActions((previous) => {
        const next = new Map(previous)
        next.delete(key)
        return next
      })
    }
  }
  function applyHold(uuid: string, onHold: boolean) {
    if (currentCall()?.uuid !== uuid) return
    voice.current?.setHold(onHold)
    patchCall(uuid, { onHold })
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
      socket.on('caller_location', (payload: unknown) => {
        const location = toCallLocation(payload)
        if (location) useCallLocationsStore.getState().saveLocation(agentId, uuid, location)
      })
      socket.on('hold_state', ({ onHold }: { onHold: boolean }) => applyHold(uuid, onHold))
      socket.on('consent_recorded', ({ decision }: { decision: 'GIVEN' | 'DECLINED' }) => {
        patchCall(uuid, { consent: decision === 'GIVEN' ? 'agreed' : 'declined', consentAt: Date.now() })
      })
    })
    const active = currentCall()
    if (active?.uuid !== uuid || active.phase !== 'active') return
    // A held call stays held when its audio is reconnected.
    engine.setHold(active.onHold)
    await engine.startMedia(realtime, 'all')
    const latest = currentCall()
    if (latest?.uuid === uuid && latest.phase === 'active' && voice.current === engine) {
      patchCall(uuid, { muted: false })
      setAudioReady(true)
    }
  }

  useEffect(() => {
    let disposed = false
    let connected = false
    // auth as a callback: every reconnect sends the newest access token, not the one from login.
    const socket = io(apiOrigin(), {
      path: '/ws/signaling',
      auth: (send) => send({ token: currentAuthToken() ?? token }),
      transports: ['websocket'],
    })
    socket.on('agent_state', (data: { availability: Availability; statusChangedAt: string }) => setAgent(data.availability, data.statusChangedAt))
    socket.on('incoming_call', (incoming: Incoming) => {
      const active = currentCall()
      if (!active || active.phase === 'wrapUp' || active.uuid === incoming.call.uuid) {
        updateCall(callFor(incoming.call, incoming))
      }
    })
    socket.on('call_state', onCallState)
    socket.on('connect_error', () => setError('Koneksi ke server panggilan terputus. Sistem sedang mencoba menyambung kembali, tunggu sebentar.'))
    socket.on('connect', () => {
      if (connected) refreshHistory()
      connected = true
      void run('recover', async () => {
        const page = await request<Page<StaffCall>>('/api/calls?status=ONGOING&pageSize=100', token)
        const active = page.items.find((item) => item.agentId === session.staff.id)
        if (!disposed && active && !currentCall()) {
          updateCall(callFor(active))
          await loadCallDetails(active)
        }
      })
    })
    return () => {
      disposed = true
      socket.disconnect()
      voice.current?.stopAll()
    }
    // The socket and authenticated requests are scoped to this login.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, session.staff.id])

  function callAction(action: string, operation: (active: CallSession, route: string) => Promise<unknown>) {
    const active = currentCall()
    if (!active) return Promise.resolve(false)
    const req = { params: { uuid: active.uuid } }
    return run('call-action', () => operation(active, resolveApiPath('/api/calls/:uuid', req.params)), action)
  }
  /**
   * One step of a guest's transaction check. After a 409 the server knows more than this page, e.g. when the
   * answer to an earlier step never arrived, so take over its state before showing the error.
   */
  async function transactionStep<T extends Pick<StaffCall, 'verificationStatus'> & { attemptsLeft: number }>(active: CallSession, route: string, path: string, body: unknown) {
    try {
      const result = await request<T>(`${route}/${path}`, token, 'POST', body)
      patchCall(active.uuid, {
        verified: verified(result),
        attempts: withFailures(currentCall()?.attempts ?? active.attempts, MAX_VERIFY_ATTEMPTS - result.attemptsLeft),
      })
      return result
    } catch (cause) {
      if (cause instanceof Error && 'status' in cause && cause.status === 409) {
        const dto = await request<StaffCall>(route, token).catch(() => null)
        if (dto) onCallState(dto)
      }
      throw cause
    }
  }
  async function updateAvailability(next: AgentStatus) {
    const staff = await request<Staff>('/api/staff/me/availability', token, 'PUT', { availability: next.toUpperCase() })
    if (staff.agent) setAgent(staff.agent.availability, staff.agent.statusChangedAt)
  }
  function mergeTicket(dto: TicketDto) {
    const ticket = toAgentTicket(dto)
    setTickets((old) => old.some((item) => item.id === ticket.id)
      ? old.map((item) => item.id === ticket.id ? ticket : item)
      : [ticket, ...old])
  }

  const actions = {
    setStatus: (next: AgentStatus) => run('availability', () => updateAvailability(next), 'setStatus'),
    answer: () => callAction('answer', async (active, route) => {
      const dto = await request<StaffCall & { session: RealtimeSession }>(`${route}/answer`, token, 'POST')
      updateCall({ ...active, phase: 'active', answeredAt: time(dto.answeredAt), verified: verified(dto), transactionCheckPassed: dto.transactionCheckPassed ?? false })
      // Microphone permission can stay pending while the agent handles the call.
      void run(`audio:${active.uuid}`, () => attachVoice(active.uuid, dto.session))
      void run('details', () => loadCallDetails(dto))
    }),
    reject: () => callAction('reject', async (active, route) => {
      await request(`${route}/reject`, token, 'POST')
      if (currentCall()?.uuid === active.uuid) updateCall(null)
    }),
    reloadCards: () => run('cards', async () => {
      const active = currentCall()
      if (active && protectiveOpen(active) && active.phase === 'active') await loadCallerCards(active.uuid, `/api/calls/${encodeURIComponent(active.uuid)}`)
    }),
    reconnectAudio: () => {
      const active = currentCall()
      if (active?.phase !== 'active') return Promise.resolve(false)
      return run(`audio:${active.uuid}`, async () => {
        const route = `/api/calls/${encodeURIComponent(active.uuid)}`
        const data = await request<{ session: RealtimeSession }>(`${route}/session`, token, 'POST')
        if (currentCall()?.uuid === active.uuid && currentCall()?.phase === 'active') {
          await attachVoice(active.uuid, data.session)
        }
      })
    },
    toggleHold: () => run('hold', async () => {
      const active = currentCall()
      const engine = voice.current
      if (!active || active.phase !== 'active' || !engine || !audioReady) return
      const req = { params: { uuid: active.uuid } }
      const route = resolveApiPath('/api/calls/:uuid', req.params)
      const onHold = !active.onHold
      // Silence this side before asking the server; open it again only once the server has resumed.
      if (onHold) engine.setHold(true)
      try {
        await request(`${route}/${onHold ? 'hold' : 'resume'}`, token, 'POST')
        applyHold(active.uuid, onHold)
      } catch (cause) {
        // After a 409 the call was already in another state than this page showed: follow the server.
        const conflict = cause instanceof Error && 'status' in cause && cause.status === 409
        const dto = conflict ? await request<StaffCall>(route, token).catch(() => null) : null
        const actual = dto ? Boolean(dto.onHoldSince) : active.onHold
        applyHold(active.uuid, actual)
        if (actual !== onHold) throw cause
      }
      void run('timeline', () => loadTimeline(active.uuid, route))
    }),
    toggleMute: () => {
      const active = currentCall()
      if (active && voice.current && audioReady) patchCall(active.uuid, { muted: voice.current.toggleMute() })
    },
    end: () => callAction('end', async (active, route) => {
      onCallState(await request<StaffCall>(`${route}/end`, token, 'POST', { notes: active.notes }))
    }),
    finishWrapUp: () => run('availability', () => updateAvailability('available'), 'finishWrapUp'),
    verify: (answers: GuestAnswers) => callAction('verify', async (active, route) => {
      const match = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(answers.birthDate.trim())
      const birthDate = match ? `${match[3]}-${match[2]}-${match[1]}` : answers.birthDate.trim()
      const result = await request<{ match: boolean; attemptsLeft: number }>(`${route}/verify`, token, 'POST', {
        phone: answers.phone.replace(/\D/g, ''), birthDate, motherMaidenName: answers.motherName.trim(),
      })
      const attempts = withFailures(currentCall()?.attempts ?? active.attempts, MAX_VERIFY_ATTEMPTS - result.attemptsLeft)
      patchCall(active.uuid, { verified: result.match, attempts: result.match ? [...attempts, { ok: true }] : attempts })
      const dto = await request<StaffCall>(route, token)
      await loadCallDetails(dto, result.match ? answers.phone : dto.guestPhone)
    }),
    /** Step 1 for a guest: an account number or card digits show their recent transactions, for the caller of this function only. */
    checkTransactions: async (query: TransactionQuery): Promise<TransactionCheck | undefined> => {
      let result: TransactionCheck | undefined
      await callAction('checkTransactions', async (active, route) => {
        result = await transactionStep<TransactionCheck & Pick<StaffCall, 'verificationStatus'>>(active, route, 'transaction-check', query)
        void run('timeline', () => loadTimeline(active.uuid, route))
      })
      return result
    },
    /** Step 2: `true` opens cards and fraud reports for the rest of the call, `false` uses an attempt. */
    decideTransactions: async (confirmed: boolean): Promise<TransactionDecision | undefined> => {
      let result: TransactionDecision | undefined
      await callAction('decideTransactions', async (active, route) => {
        const decision = await transactionStep<TransactionDecision & Pick<StaffCall, 'verificationStatus'>>(active, route, 'transaction-check/decision', { confirmed })
        result = decision
        patchCall(active.uuid, { transactionCheckPassed: decision.transactionCheckPassed })
        void run('timeline', () => loadTimeline(active.uuid, route))
        if (decision.transactionCheckPassed) void run('cards', () => loadCallerCards(active.uuid, route))
      })
      return result
    },
    block: (cardId: string, reason: BlockReason) => callAction('block', async (active, route) => {
      const card = active.cards.find((item) => item.id === cardId)
      if (!card) throw new UserFacingError('Kartu tidak ditemukan di data nasabah ini. Muat ulang daftar kartu, lalu coba lagi.')
      const result = await request<Blocked>(`${route}/cards/${encodeURIComponent(cardId)}/block`, token, 'POST', { reason })
      patchCall(active.uuid, {
        lastBlock: { cardId, cardName: card.name, maskedNumber: card.maskedNumber, reason, ref: result.blockRef, at: Date.parse(result.blockedAt) },
        cards: (currentCall()?.cards ?? []).map((item) => item.id === cardId ? { ...item, status: 'BLOCKED', blockRef: result.blockRef } : item),
      })
    }),
    reportFraud: (summary: string) => callAction('reportFraud', async (active, route) => {
      await request(`${route}/fraud-report`, token, 'POST', { summary })
      patchCall(active.uuid, { fraudReported: true })
    }),
    setNotes: (notes: string) => {
      const active = currentCall()
      if (active) patchCall(active.uuid, { notes })
    },
    saveNotes: () => callAction('saveNotes', async (active, route) => {
      await request(`${route}/notes`, token, 'PUT', { notes: active.notes })
      patchCall(active.uuid, { notesSavedAt: Date.now() })
    }),
    createTicket: (ticket: NewTicket) => callAction('createTicket', async (active) => {
      const created = await request<TicketDto>('/api/tickets', token, 'POST', {
        callUuid: active.uuid, category: ticket.category, subject: ticket.subject,
        description: ticket.internalNote.trim() || ticket.subject, contactPhone: active.caller.mode === 'GUEST' && active.caller.maskedPhone !== '—' ? active.caller.maskedPhone : undefined,
      })
      mergeTicket(created)
      if (ticketsNeeded) ticketResource.reload()
      patchCall(active.uuid, { ticketIds: [...active.ticketIds, created.ticketNumber] })
      if (ticket.publicNote.trim()) {
        const saved = await run('ticket-note', async () => mergeTicket(await request<TicketDto>('/api/tickets/:ticketNo/notes', token, 'POST', { message: ticket.publicNote, isPublic: true }, undefined, { params: { ticketNo: created.ticketNumber } })))
        if (!saved) setError(`Tiket ${created.ticketNumber} sudah dibuat. Catatan publik belum tersimpan.`)
      }
    }),
    openTicket: (id: string) => run(`ticket:${id}`, async () => mergeTicket(await request<TicketDto>('/api/tickets/:ticketNo', token, 'GET', undefined, undefined, { params: { ticketNo: id } })), 'detail'),
    updateTicket: async (id: string, expectedStatus: TicketStatus, status: TicketStatus, details?: { message?: string; resolutionNotes?: string }) => {
      let saved = false
      await run(`ticket:${id}`, async () => {
        const route = '/api/tickets/:ticketNo'
        const req = { params: { ticketNo: id } }
        const latest = await request<TicketDto>(route, token, 'GET', undefined, undefined, req)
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
        mergeTicket(await request<TicketDto>(route, token, 'PATCH', { status, ...details }, undefined, req))
        const statuses = ticketFilterStatuses(ticketFilter)
        if (statuses && !statuses.includes(status)) {
          setTicketListing((listing) => listing && listing.key === ticketListKey && listing.ids.includes(id)
            ? { ...listing, total: Math.max(0, listing.total - 1), ids: listing.ids.filter((ticketId) => ticketId !== id) }
            : listing)
        }
        saved = true
      }, 'status')
      return saved
    },
    addTicketNote: (id: string, text: string, visibility: 'public' | 'internal') => run(`ticket:${id}`, async () => mergeTicket(await request<TicketDto>('/api/tickets/:ticketNo/notes', token, 'POST', { message: text, isPublic: visibility === 'public' }, undefined, { params: { ticketNo: id } })), 'note'),
  }
  return { state: { call, history, tickets, status: statusFor(availability), statusSince }, historyResource, historyPartial: source?.complete !== true, historyTotal: source?.total, ticketsLoading: ticketsNeeded && ticketsLoading, ticketResource, ticketPageItems, ticketList, pendingActions, actions, error, clearError: () => setError(null), audioReady }
}

export type ConsoleActions = ReturnType<typeof useAgentConsole>['actions']
