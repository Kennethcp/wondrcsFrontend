import { act, render, renderHook, screen, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import type { ApiCallEvent, ApiStaffCall } from '../api/types'
import { useDashboardAlerts } from '../hooks/useDashboardAlerts'
import { FRAUD_RECONCILE_MS, useFraudHistory } from '../hooks/useFraudHistory'
import { FraudWatchlistPage } from '../pages/supervisor/FraudWatchlistPage'
import type { DashboardAlert } from '../utilities/fraudAlerts'

const timestamp = '2026-12-22T03:42:36.000Z'
const event = (type: string, occurredAt = timestamp): ApiCallEvent => ({ type, occurredAt, actorType: 'AGENT', detail: null })
function call(uuid: string, overrides: Partial<ApiStaffCall> = {}): ApiStaffCall {
  return {
    uuid, callerType: 'GUEST', customerId: null, deviceId: 'test', guestName: 'Tamu', guestPhone: null,
    callReason: 'GENERAL', verificationStatus: 'VERIFIED', failedVerifications: 0, verifiedBy: 1, verifiedAt: timestamp,
    agentId: 1, status: 'ENDED', queuedAt: timestamp, answeredAt: timestamp, endedAt: timestamp, durationSec: 20, endedBy: 'AGENT', agentNotes: null, candidateType: 'DIRECT',
    ...overrides,
  }
}

let container: HTMLDivElement
let unmount: (() => void) | undefined
let fetchMock: MockInstance<typeof fetch>

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'))
  unmount = undefined
  fetchMock = vi.spyOn(globalThis, 'fetch')
})

afterEach(() => {
  unmount?.()
  fetchMock.mockRestore()
  container.remove()
  vi.useRealTimers()
})

function Watchlist({ alerts = [] }: { alerts?: DashboardAlert[] }) {
  const history = useFraudHistory()
  return <FraudWatchlistPage stream={{ alerts, connected: true, error: false, retry: vi.fn() }} history={history} />
}

it('memulihkan alert tersimpan, menyatukan alert realtime, dan menautkan riwayat dengan UUID', async () => {
  const calls = [
    call('CALL-FRAUD'),
    call('CALL-LOCKED', { verificationStatus: 'FAILED', failedVerifications: 3 }),
    call('CALL-CATEGORY-ONLY', { callReason: 'FRAUD_REPORT' }),
    call('CALL-UNVERIFIED', { verificationStatus: 'UNVERIFIED' }),
  ]
  const requests: URL[] = []
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    requests.push(url)
    let data: unknown = []
    if (url.pathname === '/api/calls') {
      const page = Number(url.searchParams.get('page'))
      data = { page, pageSize: 15, total: 16, items: page === 1 ? calls : [call('CALL-OLDER')] }
    } else if (url.pathname === '/api/calls/CALL-FRAUD/events') data = [event('FRAUD_REPORTED')]
    else if (url.pathname === '/api/calls/CALL-LOCKED/events') data = [event('VERIFICATION_FAILED', '2026-12-22T03:42:00.000Z'), event('VERIFICATION_FAILED', '2026-12-22T03:42:10.000Z'), event('VERIFICATION_FAILED')]
    else if (url.pathname === '/api/calls/CALL-OLDER/events') data = [event('FRAUD_REPORTED', '2026-12-20T03:42:36.000Z')]
    return Response.json({ success: true, data })
  })
  const live: DashboardAlert[] = [
    { kind: 'FRAUD_REPORTED', callUuid: 'CALL-FRAUD', agentId: 1, at: '2026-12-22T03:42:37.000Z' },
    { kind: 'FRAUD_REPORTED', callUuid: 'CALL-LIVE', agentId: 1, at: '2026-12-22T03:43:00.000Z' },
  ]
  const view = render(<MemoryRouter><Watchlist alerts={live} /></MemoryRouter>, { container })
  unmount = view.unmount
  const list = screen.getByRole('region', { name: 'Daftar alert' })
  await within(list).findByText('CALL-LOCKED')
  expect(within(list).getAllByText('CALL-FRAUD')).toHaveLength(1)
  expect(within(list).getAllByText('CALL-LOCKED')).toHaveLength(1)
  expect(within(list).getByText('CALL-LIVE')).toBeVisible()
  expect(within(list).queryByText('CALL-CATEGORY-ONLY')).not.toBeInTheDocument()
  expect(within(list).getByText('CALL-FRAUD').closest('a')).toHaveAttribute('href', '/supervisor/riwayat/CALL-FRAUD')
  expect(requests.filter((url) => url.pathname === '/api/calls').map((url) => url.searchParams.get('pageSize'))).toEqual(['15'])
  expect(requests.some((url) => url.pathname.includes('CALL-UNVERIFIED'))).toBe(false)
  expect(requests.some((url) => url.pathname.endsWith('/recording'))).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Muat panggilan sebelumnya' }))
  expect(await screen.findByText('CALL-OLDER')).toBeVisible()
  await userEvent.selectOptions(screen.getByLabelText('Filter jenis alert'), 'VERIFICATION_FAILED')
  expect(screen.queryByText('CALL-FRAUD')).not.toBeInTheDocument()
  expect(screen.getByText('CALL-LOCKED')).toBeVisible()

  view.unmount()
  unmount = undefined
  container.remove()
  container = document.body.appendChild(document.createElement('div'))
  const reopened = render(<MemoryRouter><Watchlist /></MemoryRouter>, { container })
  unmount = reopened.unmount
  expect(await screen.findByText('CALL-FRAUD')).toBeVisible()
  expect(screen.queryByText('CALL-LIVE')).not.toBeInTheDocument()
})

it('merekonsiliasi alert yang terlewat, menggunakan cache panggilan final, dan berhenti saat halaman ditutup', async () => {
  vi.useFakeTimers()
  let reported = false
  let ended = false
  const requests: string[] = []
  fetchMock.mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname
    requests.push(path)
    const data = path === '/api/calls' ? { items: [call('CALL-ACTIVE', { status: ended ? 'ENDED' : 'ONGOING', endedAt: ended ? timestamp : null })], total: 1, page: 1, pageSize: 15 } : reported ? [event('FRAUD_REPORTED')] : []
    return Response.json({ success: true, data })
  })
  const view = renderHook(({ enabled }) => useFraudHistory(enabled), { initialProps: { enabled: true }, container })
  unmount = view.unmount
  const tick = async (ms = 0) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms) }) }
  await tick()
  expect(view.result.current.archive).toEqual([])
  reported = true
  await tick(FRAUD_RECONCILE_MS)
  expect(view.result.current.archive.map((alert) => alert.callUuid)).toEqual(['CALL-ACTIVE'])
  ended = true
  await tick(FRAUD_RECONCILE_MS)
  expect(requests.filter((path) => path.endsWith('/events'))).toHaveLength(3)
  await tick(FRAUD_RECONCILE_MS)
  expect(requests.filter((path) => path.endsWith('/events'))).toHaveLength(3)
  expect(requests.filter((path) => path === '/api/calls')).toHaveLength(4)
  view.rerender({ enabled: false })
  await tick(FRAUD_RECONCILE_MS * 3)
  expect(requests.filter((path) => path === '/api/calls')).toHaveLength(4)
})

it('menerima alert SSE yang terfragmentasi dan mengabaikan frame rusak', async () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>
  const stream = new ReadableStream<Uint8Array>({ start(value) { controller = value } })
  fetchMock.mockResolvedValue(new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }))
  const hook = renderHook(() => useDashboardAlerts('test'), { container })
  unmount = hook.unmount
  const writer = new TextEncoder()
  await act(async () => {
    controller.enqueue(writer.encode('event: alert\ndata: broken\n\nevent:alert\ndata: {"kind":"FRAUD_'))
    controller.enqueue(writer.encode('REPORTED","callUuid":"SSE-CALL","agentId":1,"at":"2026-12-22T03:42:36.000Z"}\n\n'))
  })
  await vi.waitFor(() => expect(hook.result.current.alerts.map((alert) => alert.callUuid)).toEqual(['SSE-CALL']))
  expect(hook.result.current.connected).toBe(true)
  hook.unmount()
  unmount = undefined
  controller.close()
})
