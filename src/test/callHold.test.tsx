import { act, cleanup, renderHook, waitFor } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { toCallRecord } from '../api/mappers'
import { useAgentConsole } from '../hooks/useAgentConsole'
import type { Session } from '../utilities/api/staffApi'

const socket = vi.hoisted(() => {
  const main = new Map<string, (payload?: unknown) => void>()
  const call = new Map<string, (payload?: unknown) => void>()
  const on = (handlers: typeof main) => ({
    on: (name: string, handler: (payload?: unknown) => void) => handlers.set(name, handler), disconnect: () => {},
  })
  return { main, call, on }
})
const engine = vi.hoisted(() => ({ setHold: vi.fn(), startMedia: vi.fn() }))
vi.mock('socket.io-client', () => ({ io: () => socket.on(socket.main) }))
vi.mock('../utilities/audio/backend', () => ({
  VoiceEngine: class {
    setHold = engine.setHold
    startMedia = engine.startMedia
    stopAll() {}
    async connectCallSocket(_url: string, _session: unknown, attach: (s: unknown) => void) { attach(socket.on(socket.call)) }
  },
}))

const date = '2026-12-27T04:00:00.000Z'
const session: Session = {
  token: 'agent-test', expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}
const customer = { id: 5, cif: 'CIF-100001', fullName: 'Nadia Uji', phone: '080000000001' }
const base = {
  uuid: 'CALL-1', agentId: 1, status: 'ONGOING' as const, durationSec: null, callerType: 'AUTHENTICATED' as 'AUTHENTICATED' | 'GUEST',
  customerId: 5, customer: customer as typeof customer | null, guestName: null as string | null, guestPhone: null, callReason: 'GENERAL' as const,
  verificationStatus: 'LOGGED_IN' as 'LOGGED_IN' | 'VERIFIED', failedVerifications: 0, queuedAt: date, answeredAt: date, endedAt: null,
  agentNotes: null, candidateType: null, onHoldSince: null as string | null,
}
let dto: typeof base
let failure: { status: number; code: string } | null
let posts: string[]
let fetchMock: MockInstance<typeof fetch>

beforeEach(() => {
  socket.main.clear()
  socket.call.clear()
  engine.setHold.mockReset()
  engine.startMedia.mockReset()
  dto = { ...base }
  failure = null
  posts = []
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { pathname, searchParams } = new URL(String(input), window.location.origin)
    const ok = (data: unknown) => Response.json({ success: true, data })
    const step = /\/(hold|resume)$/.exec(pathname)?.[1]
    if (step) {
      posts.push(`${init?.method} ${step}`)
      if (failure) return Response.json({ success: false, error: { code: failure.code, message: failure.code } }, { status: failure.status })
      dto.onHoldSince = step === 'hold' ? date : null
      return ok(dto)
    }
    if (pathname.endsWith('/session')) return ok({ session: {} })
    if (/\/(events|cards)$/.test(pathname)) return ok([])
    if (pathname === '/api/calls/CALL-1') return ok(dto)
    if (pathname === '/api/calls' && searchParams.get('status') === 'ONGOING') return ok({ items: [dto], total: 1 })
    return ok({ items: [], total: 0 })
  })
})
afterEach(() => {
  cleanup()
  fetchMock.mockRestore()
})

/** The console after a page reload during a call, with the audio reconnected. */
async function openCall() {
  const { result } = renderHook(() => useAgentConsole(session, false))
  await act(async () => { socket.main.get('connect')!() })
  await waitFor(() => {
    expect(result.current.state.call).not.toBeNull()
    expect(result.current.pendingActions.size).toBe(0)
  })
  await act(async () => { await result.current.actions.reconnectAudio() })
  expect(result.current.audioReady).toBe(true)
  return result
}

it('menahan dan melanjutkan panggilan lewat server', async () => {
  const result = await openCall()
  await act(async () => { await result.current.actions.toggleHold() })
  expect(result.current.state.call?.onHold).toBe(true)
  expect(engine.setHold).toHaveBeenLastCalledWith(true)
  await act(async () => { await result.current.actions.toggleHold() })
  expect(result.current.state.call?.onHold).toBe(false)
  expect(engine.setHold).toHaveBeenLastCalledWith(false)
  expect(posts).toEqual(['POST hold', 'POST resume'])
})

it('tetap ditahan setelah halaman dimuat ulang dan audio disambung ulang', async () => {
  dto.onHoldSince = date
  const result = await openCall()
  expect(result.current.state.call?.onHold).toBe(true)
  expect(engine.setHold).toHaveBeenCalledWith(true)
  expect(engine.setHold.mock.invocationCallOrder[0]).toBeLessThan(engine.startMedia.mock.invocationCallOrder[0])
})

it('mengembalikan audio jika server gagal menahan, dan tetap ditahan jika gagal melanjutkan', async () => {
  const result = await openCall()
  failure = { status: 502, code: 'UPSTREAM_ERROR' }
  await act(async () => { await result.current.actions.toggleHold() })
  expect(result.current.state.call?.onHold).toBe(false)
  expect(engine.setHold).toHaveBeenLastCalledWith(false)
  expect(result.current.error).not.toBeNull()

  failure = null
  await act(async () => { await result.current.actions.toggleHold() })
  failure = { status: 502, code: 'UPSTREAM_ERROR' }
  await act(async () => { await result.current.actions.toggleHold() })
  expect(result.current.state.call?.onHold).toBe(true)
  expect(engine.setHold).toHaveBeenLastCalledWith(true)
})

it('mengikuti status tahan dari server', async () => {
  const result = await openCall()
  act(() => socket.call.get('hold_state')!({ onHold: true, since: date }))
  expect(result.current.state.call?.onHold).toBe(true)
  act(() => socket.call.get('hold_state')!({ onHold: false }))
  expect(result.current.state.call?.onHold).toBe(false)

  dto.onHoldSince = date
  failure = { status: 409, code: 'CALL_ALREADY_ON_HOLD' }
  await act(async () => { await result.current.actions.toggleHold() })
  expect(result.current.state.call?.onHold).toBe(true)
  expect(result.current.error).toBeNull()
})

it('memulihkan nama nasabah setelah halaman dimuat ulang', async () => {
  const result = await openCall()
  expect(result.current.state.call?.caller).toMatchObject({ name: 'Nadia Uji', maskedCif: '•••• 0001', maskedPhone: '080000000001' })
})

it('memulihkan nama tamu terverifikasi tanpa mencari nasabah lagi', async () => {
  dto = { ...base, callerType: 'GUEST', guestName: 'Tamu Uji', verificationStatus: 'VERIFIED' }
  const result = await openCall()
  expect(result.current.state.call?.caller).toMatchObject({ name: 'Nadia Uji', guestName: 'Tamu Uji', identified: true })
  expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/api/customers'))).toBe(false)
})

it('menampilkan nama dan CIF nasabah di riwayat, dengan cadangan bila tidak dikirim', () => {
  expect(toCallRecord({ ...base, status: 'ENDED' })).toMatchObject({ name: 'Nadia Uji', detail: 'CIF •••• 0001 · Nasabah login' })
  expect(toCallRecord({ ...base, status: 'ENDED', customer: null })).toMatchObject({ name: 'Nasabah wondr', detail: 'Nasabah login' })
})

it('mesin audio menghentikan mikrofon saat ditahan dan menghormati status bisu', async () => {
  const { VoiceEngine } = await vi.importActual<typeof import('../utilities/audio/backend')>('../utilities/audio/backend')
  const voice = new VoiceEngine({ onLog: () => {} })
  const producer = { closed: false, pause: vi.fn(), resume: vi.fn() }
  const speaker = document.createElement('audio')
  Object.assign(voice, { producer, audioEl: speaker })

  voice.setHold(true)
  expect(producer.pause).toHaveBeenCalledOnce()
  expect(speaker.muted).toBe(true)
  expect(voice.toggleMute()).toBe(false)
  voice.setHold(false)
  expect(producer.resume).toHaveBeenCalledOnce()
  expect(speaker.muted).toBe(false)

  voice.toggleMute()
  voice.setHold(true)
  voice.setHold(false)
  expect(producer.resume).toHaveBeenCalledOnce()
})
