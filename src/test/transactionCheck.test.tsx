import { act, cleanup, renderHook, waitFor } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { useAgentConsole } from '../hooks/useAgentConsole'
import type { Session } from '../utilities/api/staffApi'

const handlers = vi.hoisted(() => new Map<string, (payload?: unknown) => void>())
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (name: string, handler: (payload?: unknown) => void) => handlers.set(name, handler),
    once: vi.fn(), removeAllListeners: vi.fn(), disconnect: vi.fn(),
  }),
}))

const date = '2026-12-27T04:00:00.000Z'
const session: Session = {
  token: 'agent-test', expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}
const guest = {
  uuid: 'CALL-1', agentId: 1, status: 'ONGOING', durationSec: null, callerType: 'GUEST', customerId: null, deviceId: 'test',
  guestName: 'Tamu Uji', guestPhone: null, callReason: 'BLOCK_CARD', verificationStatus: 'VERIFIED', failedVerifications: 0,
  transactionCheckPassed: false, queuedAt: date, answeredAt: date, endedAt: null, agentNotes: null, candidateType: null,
}
const card = { id: 7, cardType: 'DEBIT', maskedNumber: '5264-****-****-4321', maskedAccountNumber: '******7890', status: 'ACTIVE' }
const transaction = { occurredAt: date, amount: 87500, direction: 'DEBIT', type: 'QRIS', counterparty: null }

let fetchMock: MockInstance<typeof fetch>
/** The call as the server holds it. */
let dto: typeof guest
let conflict: string | null

const conflictResponse = (code: string) => Response.json({ success: false, error: { code, message: code } }, { status: 409 })

beforeEach(() => {
  handlers.clear()
  dto = { ...guest }
  conflict = null
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { pathname, searchParams } = new URL(String(input), window.location.origin)
    const body = init?.body ? JSON.parse(String(init.body)) : {}
    const ok = (data: unknown) => Response.json({ success: true, data })
    const outcome = () => ({ verificationStatus: dto.verificationStatus, attemptsLeft: 3 - dto.failedVerifications })
    const fail = () => {
      dto.failedVerifications += 1
      if (dto.failedVerifications >= 3) dto.verificationStatus = 'FAILED'
    }
    if (pathname.endsWith('/transaction-check')) {
      if (conflict) return conflictResponse(conflict)
      const match = body.cardLast4 === '4321' || body.accountNumber === '1234567890'
      if (!match) fail()
      return ok({ match, ...outcome(), transactions: match ? [transaction] : null })
    }
    if (pathname.endsWith('/transaction-check/decision')) {
      if (body.confirmed) dto.transactionCheckPassed = true
      else fail()
      return ok({ transactionCheckPassed: dto.transactionCheckPassed, ...outcome() })
    }
    if (pathname.endsWith('/verify')) {
      dto.verificationStatus = 'VERIFIED'
      return ok({ match: true, ...outcome(), customer: null })
    }
    if (pathname.endsWith('/cards')) {
      return dto.callerType === 'GUEST' && !dto.transactionCheckPassed ? conflictResponse('TRANSACTION_CHECK_REQUIRED') : ok([card])
    }
    if (pathname.endsWith('/events')) return ok([])
    if (pathname === '/api/calls/CALL-1') return ok(dto)
    if (pathname === '/api/calls' && searchParams.get('status') === 'ONGOING') return ok({ items: [dto], total: 1 })
    return ok({ items: [], total: 0 })
  })
})
afterEach(() => {
  cleanup()
  fetchMock.mockRestore()
})

const requests = (suffix: string) => fetchMock.mock.calls
  .filter(([input]) => new URL(String(input), window.location.origin).pathname.endsWith(suffix))
  .map(([, init]) => init?.body ? JSON.parse(String(init.body)) as unknown : undefined)

/** Opens the console while the call above is already ongoing, as after a page reload. */
async function resumeCall() {
  const { result } = renderHook(() => useAgentConsole(session, false))
  await act(async () => { handlers.get('connect')!() })
  await waitFor(() => {
    expect(result.current.state.call).not.toBeNull()
    expect(result.current.pendingActions.size).toBe(0)
  })
  return result
}

it('tidak meminta kartu tamu sebelum transaksi dikonfirmasi, lalu memuatnya setelah cocok', async () => {
  dto.verificationStatus = 'UNVERIFIED'
  const result = await resumeCall()
  await act(async () => { await result.current.actions.verify({ phone: '081122334455', birthDate: '14/05/1995', motherName: 'Siti' }) })
  expect(result.current.state.call?.verified).toBe(true)
  await act(async () => { await result.current.actions.reloadCards() })
  expect(requests('/cards')).toHaveLength(0)

  let check: unknown
  await act(async () => { check = await result.current.actions.checkTransactions({ accountNumber: '1234567890' }) })
  expect(check).toMatchObject({ match: true, transactions: [transaction] })
  expect(requests('/transaction-check')).toEqual([{ accountNumber: '1234567890' }])
  expect(JSON.stringify(result.current.state.call)).not.toContain('87500')
  expect(requests('/cards')).toHaveLength(0)

  await act(async () => { await result.current.actions.decideTransactions(true) })
  expect(requests('/transaction-check/decision')).toEqual([{ confirmed: true }])
  await waitFor(() => expect(result.current.state.call?.cards).toHaveLength(1))
  expect(result.current.state.call).toMatchObject({ transactionCheckPassed: true, cardsLoadStatus: 'ready' })
  expect(result.current.error).toBeNull()
})

it('nomor salah dan transaksi yang ditolak memakai kesempatan yang sama, lalu mengunci panggilan', async () => {
  dto.failedVerifications = 1
  const result = await resumeCall()
  await act(async () => { await result.current.actions.checkTransactions({ cardLast4: '0000' }) })
  expect(result.current.state.call).toMatchObject({ verified: true, attempts: [{ ok: false }, { ok: false }] })

  await act(async () => { await result.current.actions.checkTransactions({ cardLast4: '4321' }) })
  await act(async () => { await result.current.actions.decideTransactions(false) })
  expect(result.current.state.call).toMatchObject({ verified: false, transactionCheckPassed: false })
  expect(result.current.state.call?.attempts).toHaveLength(3)
  expect(requests('/cards')).toHaveLength(0)
})

it('memulihkan akses kartu setelah halaman dimuat ulang', async () => {
  dto.transactionCheckPassed = true
  const result = await resumeCall()
  expect(result.current.state.call).toMatchObject({ transactionCheckPassed: true, cardsLoadStatus: 'ready' })
})

it('mengikuti keadaan server saat jawaban sebelumnya tidak pernah sampai', async () => {
  const result = await resumeCall()
  dto.transactionCheckPassed = true
  conflict = 'VERIFICATION_NOT_REQUIRED'
  let check: unknown = 'belum'
  await act(async () => { check = await result.current.actions.checkTransactions({ cardLast4: '4321' }) })
  expect(check).toBeUndefined()
  await waitFor(() => expect(result.current.state.call?.cards).toHaveLength(1))
  expect(result.current.state.call?.transactionCheckPassed).toBe(true)
})

it('nasabah login tetap melihat kartunya tanpa cek transaksi', async () => {
  dto = { ...guest, callerType: 'AUTHENTICATED', verificationStatus: 'LOGGED_IN' }
  const result = await resumeCall()
  expect(result.current.state.call?.cards).toHaveLength(1)
})
