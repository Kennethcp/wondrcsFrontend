import { act, fireEvent, render, renderHook, screen } from '@testing-library/react/pure'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { useResource } from '../hooks/useResource'
import { usePerformanceData } from '../hooks/usePerformanceData'
import { reportSince } from '../utilities/performance/agentPerformance'
import type { PeriodKey } from '../types'
import { useHistorySearch } from '../hooks/useHistorySearch'
import { DEFAULT_HISTORY_QUERY, type HistoryQuery } from '../utilities/agentHistory'
import { useSupervisorLive } from '../hooks/useSupervisorLive'
import { useDashboardAlerts } from '../hooks/useDashboardAlerts'
import type { supervisorRoutes } from '../utilities/routing/workspaceRoutes'
import type { Session } from '../utilities/api/staffApi'
import { AgentConsolePage } from '../pages/AgentConsolePage'
import { SupervisorDashboardPage } from '../pages/SupervisorDashboardPage'
import { StaffManagementPage } from '../pages/admin/StaffManagementPage'

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), disconnect: vi.fn() }),
}))

const session: Session = {
  token: 'agent-test',
  expiresAt: new Date(Date.now() + 900_000).toISOString(),
  staff: {
    id: 1, fullName: 'Agent Uji', role: 'AGENT',
    agent: { employeeCode: 'AGT-01', availability: 'AVAILABLE', statusChangedAt: '2026-12-19T00:00:00Z' },
  },
}
const snapshot = {
  queue: { emergency: 0, standard: 0, emergencySlaBreached: false, calls: [] },
  agents: { counts: { AVAILABLE: 0, BUSY: 0, WRAP_UP: 0, AWAY: 0, OFFLINE: 0 }, roster: [] },
  today: { ended: 0, missed: 0, failed: 0, cancelled: 0, total: 0 },
  tickets: { open: 0, overdue: 0, completed: 0 },
}

let testContainer: HTMLDivElement
let unmount: (() => void) | undefined
let fetchMock: MockInstance<typeof fetch>

beforeEach(() => {
  vi.useFakeTimers()
  testContainer = document.body.appendChild(document.createElement('div'))
  unmount = undefined
  fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    if (url.pathname === '/api/dashboard/stream') return new Response(null, { status: 503 })
    if (url.pathname === '/api/dashboard/snapshot') return Response.json({ success: true, data: snapshot })
    return Response.json({ success: true, data: { items: [], total: 0, page: 1, pageSize: 100 } })
  })
})

afterEach(() => {
  unmount?.()
  testContainer.remove()
  fetchMock.mockRestore()
  vi.useRealTimers()
})

const paths = () => fetchMock.mock.calls.map(([url]) => new URL(String(url), window.location.origin).pathname)
const count = (path: string) => paths().filter((item) => item === path).length
const tick = async (ms = 0) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms) }) }

it('menjalankan polling supervisor hanya untuk resource sesuai halaman aktif', async () => {
  type Page = keyof typeof supervisorRoutes
  const hook = renderHook(({ page, review }: { page: Page; review: boolean }) => useSupervisorLive(page, review), {
    initialProps: { page: 'Riwayat' as Page, review: false }, container: testContainer,
  })
  unmount = hook.unmount
  await tick(35_000)
  expect(fetchMock).not.toHaveBeenCalled()

  hook.rerender({ page: 'Wallboard', review: false })
  await tick()
  expect(count('/api/dashboard/snapshot')).toBe(1)
  await tick(5_000)
  expect(count('/api/dashboard/snapshot')).toBe(2)
  expect(count('/api/tickets')).toBe(0)
  expect(count('/api/dashboard/callbacks')).toBe(0)

  hook.rerender({ page: 'Riwayat', review: true })
  await tick()
  expect(count('/api/dashboard/callbacks')).toBe(2)
  await tick(5_000)
  expect(count('/api/dashboard/snapshot')).toBe(2)
  await tick(25_000)
  expect(count('/api/dashboard/snapshot')).toBe(2)
  expect(count('/api/dashboard/callbacks')).toBe(2)
  const callbackUrls = fetchMock.mock.calls.map(([input]) => new URL(String(input))).filter((url) => url.pathname === '/api/dashboard/callbacks')
  expect(callbackUrls.every((url) => url.searchParams.get('pageSize') === '1')).toBe(true)

  hook.rerender({ page: 'Tiket & SLA', review: false })
  await tick()
  expect(count('/api/tickets')).toBe(2)
  await tick(30_000)
  expect(count('/api/tickets')).toBe(4)
  expect(count('/api/dashboard/callbacks')).toBe(2)

  hook.rerender({ page: 'Performa', review: false })
  const before = paths().length
  await tick(60_000)
  expect(paths()).toHaveLength(before)

  hook.rerender({ page: 'QA & Rekaman', review: false })
  await tick(60_000)
  expect(paths()).toHaveLength(before)
})

it('tidak memulai polling baru selama request belum selesai dan membatalkannya saat halaman tidak aktif', async () => {
  let finish!: (value: string) => void
  const load = vi.fn((signal: AbortSignal) => {
    expect(signal.aborted).toBe(false)
    return new Promise<string>((resolve) => { finish = resolve })
  })
  const hook = renderHook(({ enabled }) => useResource(enabled ? 'slow' : null, load, { pollMs: 5_000 }), {
    initialProps: { enabled: true }, container: testContainer,
  })
  unmount = hook.unmount
  await tick(30_000)
  expect(load).toHaveBeenCalledTimes(1)
  await act(async () => { finish('selesai') })
  await tick(5_000)
  expect(load).toHaveBeenCalledTimes(2)
  const requestSignal = load.mock.calls[1][0]
  hook.rerender({ enabled: false })
  expect(requestSignal.aborted).toBe(true)
  await tick(30_000)
  expect(load).toHaveBeenCalledTimes(2)
  await act(async () => { finish('diabaikan') })
})

it('tidak memuat performa Agent atau tiket di background saat membuka riwayat', async () => {
  const view = render(
    <MemoryRouter initialEntries={['/agent/riwayat']}><AgentConsolePage session={session} onLogout={vi.fn()} /></MemoryRouter>,
    { container: testContainer },
  )
  unmount = view.unmount
  await tick(35_000)
  expect(count('/api/calls')).toBe(1)
  expect(count('/api/tickets')).toBe(0)

  fireEvent.click(screen.getByRole('link', { name: 'Performa' }))
  await tick()
  expect(count('/api/calls')).toBe(2)
  expect(count('/api/tickets')).toBe(0)
  await tick(35_000)
  expect(count('/api/calls')).toBe(2)
  expect(count('/api/tickets')).toBe(0)

  fireEvent.click(screen.getByRole('link', { name: 'Ticket' }))
  await tick()
  expect(count('/api/tickets')).toBe(1)
  await tick(35_000)
  expect(count('/api/tickets')).toBe(1)
})

it('riwayat Supervisor tidak memicu request wallboard, tiket, recovery, atau performa sebelum halaman tersebut dibuka', async () => {
  const view = render(
    <MemoryRouter initialEntries={['/supervisor/riwayat']}>
      <SupervisorDashboardPage name="Supervisor Uji" token="test" onSignOut={vi.fn()} />
    </MemoryRouter>,
    { container: testContainer },
  )
  unmount = view.unmount
  await tick(35_000)
  expect(count('/api/calls')).toBe(1)
  expect(count('/api/staff')).toBe(1)
  expect(count('/api/dashboard/snapshot')).toBe(0)
  expect(count('/api/tickets')).toBe(0)
  expect(count('/api/dashboard/callbacks')).toBe(0)
  expect(screen.queryByRole('link', { name: 'Recovery' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('radio', { name: 'Terlewat / gagal' }))
  await tick()
  expect(count('/api/dashboard/callbacks')).toBe(2)
  expect(screen.getByRole('heading', { name: 'Tindak lanjut hari ini' })).toBeVisible()
  expect(screen.getByText('belum memiliki tiket tindak lanjut', { exact: false })).toBeVisible()
  await tick(60_000)
  expect(count('/api/dashboard/callbacks')).toBe(2)

  fireEvent.click(screen.getByRole('link', { name: 'Performa' }))
  await tick()
  expect(count('/api/calls')).toBe(2)
  expect(count('/api/tickets')).toBe(0)
  expect(count('/api/dashboard/snapshot')).toBe(1)
  await tick(60_000)
  expect(count('/api/calls')).toBe(2)
  expect(count('/api/tickets')).toBe(0)
  expect(count('/api/dashboard/snapshot')).toBe(1)
})

it('mengurangi frekuensi reconnect layanan alert ketika layanan gagal', async () => {
  const hook = renderHook(() => useDashboardAlerts('test'), { container: testContainer })
  unmount = hook.unmount
  await tick()
  expect(count('/api/dashboard/stream')).toBe(1)
  await tick(5_000)
  expect(count('/api/dashboard/stream')).toBe(2)
  await tick(5_000)
  expect(count('/api/dashboard/stream')).toBe(2)
  await tick(5_000)
  expect(count('/api/dashboard/stream')).toBe(3)
  await tick(20_000)
  expect(count('/api/dashboard/stream')).toBe(4)
  hook.unmount()
  unmount = undefined
  await tick(60_000)
  expect(count('/api/dashboard/stream')).toBe(4)
})

it('Admin mengambil daftar staf tanpa polling saat halaman sedang idle', async () => {
  const view = render(<MemoryRouter><StaffManagementPage currentStaffId={1} /></MemoryRouter>, { container: testContainer })
  unmount = view.unmount
  await tick()
  expect(count('/api/staff')).toBe(1)
  await tick(120_000)
  expect(count('/api/staff')).toBe(1)
  expect(paths()).toEqual(['/api/staff'])
})

it('Agent membaca hanya batch panggilan terbaru sebelum filter riwayat digunakan', async () => {
  const date = new Date(Date.now() - 3 * 86_400_000).toISOString()
  const records = Array.from({ length: 300 }, (_, index) => ({
    uuid: `CALL-${index + 1}`, agentId: 1, status: 'ENDED', callerType: 'GUEST',
    guestName: 'Nasabah Uji', guestPhone: null, callReason: 'GENERAL', verificationStatus: 'VERIFIED',
    queuedAt: date, answeredAt: date, endedAt: date, durationSec: 30,
  }))
  const pages: number[] = []
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    if (url.pathname === '/api/calls') {
      const page = Number(url.searchParams.get('page'))
      const pageSize = Number(url.searchParams.get('pageSize'))
      pages.push(page)
      return Response.json({ success: true, data: { items: records.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: records.length } })
    }
    return Response.json({ success: true, data: { items: [], total: 0, page: 1, pageSize: 100 } })
  })
  const view = render(
    <MemoryRouter initialEntries={['/agent/riwayat']}><AgentConsolePage session={session} onLogout={vi.fn()} /></MemoryRouter>,
    { container: testContainer },
  )
  unmount = view.unmount
  await tick(30_000)
  expect(pages).toEqual([1])
  expect(screen.getByText('Menampilkan 15 panggilan yang sudah dimuat')).toBeVisible()
  expect(screen.getByText('CALL-15')).toBeVisible()
  expect(screen.queryByText('CALL-16')).not.toBeInTheDocument()
  fireEvent.change(screen.getByRole('combobox', { name: 'Jumlah tampilan' }), { target: { value: '30' } })
  await tick()
  expect(pages).toEqual([1])
  expect(screen.getByText('Menampilkan 30 panggilan yang sudah dimuat')).toBeVisible()
  expect(screen.getByText('CALL-30')).toBeVisible()
  fireEvent.change(screen.getByRole('combobox', { name: 'Jumlah tampilan' }), { target: { value: 'all' } })
  await tick()
  expect(pages).toEqual([1, 1, 2, 3])
  expect(screen.getByText('Menampilkan 300 dari 300 panggilan')).toBeVisible()
  await tick(30_000)
  expect(pages).toEqual([1, 1, 2, 3])
})


function historyCall(index: number, agentId = 1, date = '2026-12-19T08:00:00Z') {
  return {
    uuid: `CALL-${index}`, agentId, status: 'ENDED', callerType: 'GUEST', guestName: 'Nasabah Uji',
    guestPhone: null, callReason: 'GENERAL', verificationStatus: 'VERIFIED', queuedAt: date,
    answeredAt: date, endedAt: date, durationSec: 60,
  }
}

function paginateCalls(records: ReturnType<typeof historyCall>[]) {
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    const page = Number(url.searchParams.get('page'))
    const pageSize = Number(url.searchParams.get('pageSize'))
    return Response.json({ success: true, data: { items: records.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: records.length } })
  })
}

it('meminta 30 panggilan dengan status yang dipilih dan berhenti setelah jumlahnya cukup', async () => {
  paginateCalls(Array.from({ length: 1000 }, (_, index) => historyCall(index)))
  const filters: HistoryQuery = { ...DEFAULT_HISTORY_QUERY, limit: '30', outcome: 'COMPLETED' }
  const hook = renderHook(() => useHistorySearch({ filters, base: [], baseComplete: false }), { container: testContainer })
  unmount = hook.unmount
  await tick()
  expect(hook.result.current.records).toHaveLength(30)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const url = new URL(String(fetchMock.mock.calls[0][0]))
  expect(url.searchParams.get('pageSize')).toBe('30')
  expect(url.searchParams.get('status')).toBe('ENDED')
  await tick(30_000)
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('membatasi pencarian Agent yang jarang muncul dan melanjutkan dari halaman terakhir atas tindakan pengguna', async () => {
  paginateCalls(Array.from({ length: 1000 }, (_, index) => historyCall(index, index < 120 ? 2 : 1)))
  const hook = renderHook(() => useHistorySearch({
    filters: DEFAULT_HISTORY_QUERY, base: [], baseComplete: false, agentId: 1,
  }), { container: testContainer })
  unmount = hook.unmount
  await tick()
  expect(fetchMock).toHaveBeenCalledTimes(8)
  expect(hook.result.current.records).toEqual([])
  expect(hook.result.current.canLoadMore).toBe(true)
  act(() => hook.result.current.loadMore())
  await tick()
  expect(fetchMock).toHaveBeenCalledTimes(9)
  expect(new URL(String(fetchMock.mock.calls[8][0])).searchParams.get('page')).toBe('9')
  expect(hook.result.current.records).toHaveLength(15)
  expect(hook.result.current.canLoadMore).toBe(false)
})

it('mencari bulan lama tanpa memuat semua halaman di antara bulan sekarang dan bulan terpilih', async () => {
  const records = Array.from({ length: 360 }, (_, index) => {
    const month = 11 - Math.floor(index / 30)
    return historyCall(index, 1, new Date(2026, month, 10, 12).toISOString())
  })
  paginateCalls(records)
  const filters: HistoryQuery = { ...DEFAULT_HISTORY_QUERY, month: '2026-02' }
  const hook = renderHook(() => useHistorySearch({ filters, base: [], baseComplete: false }), { container: testContainer })
  unmount = hook.unmount
  await tick()
  expect(hook.result.current.records).toHaveLength(15)
  expect(hook.result.current.records?.every((record) => new Date(record.at).getMonth() === 1)).toBe(true)
  expect(fetchMock.mock.calls.length).toBeLessThan(10)
  expect(fetchMock.mock.calls.every(([url]) => new URL(String(url)).searchParams.get('pageSize') === '15')).toBe(true)
})

it('menunda pencarian yang sedang diketik dan mengirim UUID sebagai parameter API', async () => {
  const uuid = '11111111-1111-4111-8111-111111111111'
  paginateCalls([{ ...historyCall(1), uuid }])
  const hook = renderHook(({ query }) => useHistorySearch({
    filters: { ...DEFAULT_HISTORY_QUERY, query }, base: [], baseComplete: false, agentId: 1,
  }), { initialProps: { query: '111' }, container: testContainer })
  unmount = hook.unmount
  await tick(100)
  hook.rerender({ query: uuid })
  await tick(300)
  expect(fetchMock).not.toHaveBeenCalled()
  await tick(50)
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const url = new URL(String(fetchMock.mock.calls[0][0]))
  expect(url.searchParams.get('q')).toBe(uuid)
  expect(url.searchParams.get('pageSize')).toBe('15')
  expect(hook.result.current.records?.[0]?.id).toBe(uuid)
})


it.each([1, undefined])('memuat hanya window Performa yang dipilih dan memakai cache periode yang lebih luas (agentId %s)', async (agentId) => {
  vi.setSystemTime(new Date(2026, 11, 19, 12))
  const now = Date.now()
  const records = Array.from({ length: 1500 }, (_, index) => historyCall(index, 1, new Date(now - Math.floor(index / 10) * 86_400_000).toISOString()))
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    const page = Number(url.searchParams.get('page'))
    const pageSize = Number(url.searchParams.get('pageSize'))
    if (url.pathname === '/api/calls') {
      expect(url.searchParams.get('status')).toBe('ENDED')
      return Response.json({ success: true, data: { items: records.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: records.length } })
    }
    return Response.json({ success: true, data: { items: [], page: 1, pageSize: 100, total: 0 } })
  })

  const hook = renderHook(({ period }: { period: PeriodKey }) => usePerformanceData(true, period, now, agentId), {
    initialProps: { period: 'today' as PeriodKey }, container: testContainer,
  })
  unmount = hook.unmount
  await tick()
  expect(count('/api/calls')).toBe(1)
  expect(hook.result.current.data?.calls.every((call) => call.at >= reportSince('today', now))).toBe(true)
  expect(hook.result.current.data?.calls.length).toBeGreaterThan(0)

  hook.rerender({ period: 'week' })
  await tick()
  const afterWeek = count('/api/calls')
  expect(afterWeek).toBeGreaterThan(1)
  expect(afterWeek).toBeLessThan(6)
  expect(hook.result.current.data?.since).toBe(reportSince('week', now))
  expect(hook.result.current.data?.calls.every((call) => call.at >= reportSince('week', now))).toBe(true)

  hook.rerender({ period: 'today' })
  await tick()
  expect(count('/api/calls')).toBe(afterWeek)
  expect(hook.result.current.data?.calls.every((call) => call.at >= reportSince('today', now))).toBe(true)
})

it('mengecek tiket hanya melalui Call UUID yang relevan ketika laporan memiliki sedikit panggilan', async () => {
  vi.setSystemTime(new Date(2026, 11, 19, 12))
  const date = new Date().toISOString()
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    if (url.pathname === '/api/calls') return Response.json({ success: true, data: {
      items: [historyCall(1, 1, date), historyCall(2, 2, date)], page: 1, pageSize: 100, total: 2,
    } })
    return Response.json({ success: true, data: { items: [], page: 1, pageSize: 1, total: 1 } })
  })
  const hook = renderHook(() => usePerformanceData(true, 'today', Date.now(), 1), { container: testContainer })
  unmount = hook.unmount
  await tick()
  const ticketRequests = fetchMock.mock.calls.map(([input]) => new URL(String(input), window.location.origin)).filter((url) => url.pathname === '/api/tickets')
  expect(ticketRequests).toHaveLength(1)
  expect(ticketRequests[0].searchParams.get('callUuid')).toBe('CALL-1')
  expect(ticketRequests[0].searchParams.get('pageSize')).toBe('1')
  expect(hook.result.current.data?.calls).toEqual([expect.objectContaining({ agentId: '1', needsTicket: true })])
})

it('filter status tiket Agent meminta hanya satu halaman yang sesuai dan menggunakan halaman berikutnya saat diminta', async () => {
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), window.location.origin)
    const page = Number(url.searchParams.get('page')) || 1
    const pageSize = Number(url.searchParams.get('pageSize')) || 15
    return Response.json({ success: true, data: { items: [], total: url.pathname === '/api/tickets' ? 30 : 0, page, pageSize } })
  })
  const view = render(
    <MemoryRouter initialEntries={['/agent/tiket']}><AgentConsolePage session={session} onLogout={vi.fn()} /></MemoryRouter>,
    { container: testContainer },
  )
  unmount = view.unmount
  await tick()
  const ticketRequests = () => fetchMock.mock.calls.map(([input]) => new URL(String(input), window.location.origin)).filter((url) => url.pathname === '/api/tickets')
  expect(ticketRequests()).toHaveLength(1)
  expect(ticketRequests()[0].searchParams.get('pageSize')).toBe('15')
  expect(ticketRequests()[0].searchParams.getAll('status')).toEqual(['CREATED', 'IN_PROGRESS', 'WAITING_CUSTOMER'])

  fireEvent.click(screen.getByRole('radio', { name: 'Selesai' }))
  await tick()
  expect(ticketRequests()).toHaveLength(2)
  expect(ticketRequests()[1].searchParams.getAll('status')).toEqual(['COMPLETED'])
  expect(ticketRequests()[1].searchParams.get('page')).toBe('1')
  fireEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
  await tick()
  expect(ticketRequests()).toHaveLength(3)
  expect(ticketRequests()[2].searchParams.get('page')).toBe('2')
  expect(ticketRequests()[2].searchParams.getAll('status')).toEqual(['COMPLETED'])
  await tick(30_000)
  expect(ticketRequests()).toHaveLength(3)
})
