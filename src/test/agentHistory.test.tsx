import { act, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import type { ApiStaffCall } from '../api/types'
import type { Session } from '../utilities/api/staffApi'
import { AgentConsolePage } from '../pages/AgentConsolePage'
import { HistoryPage } from '../pages/HistoryPage'
import type { CallRecord } from '../types'

const handlers = vi.hoisted(() => new Map<string, (payload?: unknown) => void>())
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (name: string, handler: (payload?: unknown) => void) => handlers.set(name, handler),
    disconnect: vi.fn(),
  }),
}))

let fetchMock: MockInstance<typeof fetch>
let releasePageTwo: () => void
let pageTwoReady: Promise<void>

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  handlers.clear()
  fetchMock = vi.spyOn(globalThis, 'fetch')
  pageTwoReady = new Promise<void>((resolve) => { releasePageTwo = resolve })
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  releasePageTwo()
  fetchMock.mockRestore()
  handlers.clear()
})

it('menyamakan riwayat agent di beranda dan riwayat dari semua halaman serta pembaruan realtime', async () => {
  const date = new Date().toISOString()
  const session: Session = {
    token: 'agent-test', expiresAt: new Date(Date.now() + 900_000).toISOString(),
    staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: { employeeCode: 'AGT-01', availability: 'AVAILABLE', statusChangedAt: date } },
  }

  function makeCall(uuid: string, agentId: number, status: ApiStaffCall['status'], durationSec: number | null): ApiStaffCall {
    return {
      uuid, agentId, status, durationSec, callerType: 'GUEST', customerId: null, deviceId: 'test',
      guestName: 'Nasabah Uji', guestPhone: '081234567890', callReason: 'GENERAL', verificationStatus: 'VERIFIED',
      failedVerifications: 0, verifiedBy: null, verifiedAt: null, queuedAt: date,
      answeredAt: durationSec === null ? null : date, endedAt: status === 'ONGOING' ? null : date,
      endedBy: 'AGENT', agentNotes: null, candidateType: null,
    }
  }

  const first = makeCall('CALL-PAGE-1', 1, 'ENDED', 60)
  const firstPage = [first, ...Array.from({ length: 99 }, (_, i) => makeCall(`OTHER-${i}`, 2, 'ENDED', 60))]
  const secondPage = [first, makeCall('CALL-PAGE-2', 1, 'ENDED', 61), makeCall('CALL-FAILED', 1, 'FAILED', 20), makeCall('CALL-MISSED', 1, 'MISSED', null), makeCall('CALL-CANCELLED', 1, 'CANCELLED', null), makeCall('CALL-ONGOING', 1, 'ONGOING', null)]
  const liveCall = makeCall('CALL-LIVE', 1, 'ENDED', 62)
  const fetchedPages: number[] = []
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/calls' && !url.searchParams.has('status')) {
      const page = Number(url.searchParams.get('page'))
      fetchedPages.push(page)
      if (page === 2) await pageTwoReady
      return Response.json({ success: true, data: { page, pageSize: 100, total: 106, items: page === 1 ? firstPage : secondPage } })
    }
    return Response.json({ success: true, data: { items: [], total: 0, page: 1, pageSize: 100 } })
  })

  const user = userEvent.setup()
  view = render(<MemoryRouter initialEntries={['/agent']}><AgentConsolePage session={session} onLogout={vi.fn()} /></MemoryRouter>, { container: testContainer })
  await waitFor(() => expect(fetchedPages).toContain(2))

  // A terminal event can arrive before the last page finishes loading.
  act(() => { handlers.get('call_state')?.(liveCall) })
  const recent = screen.getByRole('region', { name: 'Riwayat panggilan hari ini' })
  expect(within(recent).getByText('CALL-LIVE')).toBeVisible()
  releasePageTwo()
  await within(recent).findByText('CALL-PAGE-2')
  expect(within(recent).getAllByRole('listitem')).toHaveLength(6)
  expect(within(recent).queryByText('OTHER-0')).not.toBeInTheDocument()
  expect(within(recent).queryByText('CALL-ONGOING')).not.toBeInTheDocument()

  // A row opens the call's detail over Beranda.
  const row = within(within(recent).getByText('CALL-PAGE-2').closest('li')!).getByRole('button', { name: /Lihat detail panggilan/ })
  await user.click(row)
  const detail = within(screen.getByRole('dialog', { name: 'Detail panggilan' }))
  expect(detail.getByText('CALL-PAGE-2')).toBeVisible()
  await user.click(detail.getByRole('button', { name: 'Tutup' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(row).toHaveFocus()

  const status = screen.getByRole('region', { name: 'Status ketersediaan' })
  expect(within(status).getByText('Panggilan hari ini').parentElement).toHaveTextContent('6')
  expect(within(status).getByText('AHT').parentElement).toHaveTextContent('01:01')
  const today = screen.getByRole('region', { name: 'Hari ini' })
  expect(within(today).getByText('Total panggilan').parentElement).toHaveTextContent('6')
  expect(within(today).getByText('Panggilan selesai').parentElement).toHaveTextContent('3')
  expect(within(today).getByText('AHT').parentElement).toHaveTextContent('01:01')

  await user.click(screen.getByRole('link', { name: 'Riwayat' }))
  const table = screen.getByRole('table')
  expect(screen.queryByRole('combobox', { name: 'Filter Agent' })).not.toBeInTheDocument()
  expect(within(table).getAllByText('CALL-PAGE-1')).toHaveLength(1)
  expect(within(table).getByText('CALL-LIVE')).toBeVisible()
  expect(within(table).getByText('CALL-CANCELLED').closest('tr')).toHaveTextContent('Dibatalkan')
  expect(within(table).getByText('CALL-MISSED').closest('tr')).toHaveTextContent('Terlewat')
  expect(within(table).getByText('CALL-FAILED').closest('tr')).toHaveTextContent('Gagal')
  expect(screen.getByText('Rata-rata durasi').parentElement).toHaveTextContent('01:01')
  expect(screen.getAllByText('Panggilan hari ini').every((label) => label.parentElement?.textContent?.includes('6'))).toBe(true)

  await user.click(screen.getByRole('radio', { name: 'Gagal' }))
  expect(within(table).getByText('CALL-FAILED')).toBeVisible()
  expect(within(table).queryByText('CALL-LIVE')).not.toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: 'Semua' }))
  await user.type(screen.getByRole('searchbox', { name: 'Cari riwayat' }), 'call-page-2')
  expect(within(table).getByText('CALL-PAGE-2')).toBeVisible()
  expect(within(table).queryByText('CALL-PAGE-1')).not.toBeInTheDocument()

  await user.clear(screen.getByRole('searchbox', { name: 'Cari riwayat' }))
  act(() => { handlers.get('connect')?.() })
  secondPage.push(makeCall('CALL-RECONNECTED', 1, 'FAILED', null))
  act(() => { handlers.get('connect')?.() })
  await within(table).findByText('CALL-RECONNECTED')
  expect(within(table).getAllByText('CALL-LIVE')).toHaveLength(1)
  expect(screen.getAllByText('Panggilan hari ini').every((label) => label.parentElement?.textContent?.includes('7'))).toBe(true)
})


it('memfilter bulan serta membuka detail panggilan dengan catatan dan timeline', async () => {
  const today = new Date(2026, 11, 19, 10)
  const call: CallRecord = {
    id: 'CALL-TODAY', at: today.getTime(), name: 'Nasabah Uji', detail: '0812 •••• 7890',
    mode: 'GUEST', category: 'GENERAL', outcome: 'COMPLETED', verification: 'VERIFIED', durationSeconds: 60,
  }
  const history: CallRecord[] = [
    call,
    { ...call, id: 'CALL-OTHER-DAY', at: new Date(2026, 11, 3, 10).getTime() },
    { ...call, id: 'CALL-OTHER-MONTH', at: new Date(2026, 10, 19, 10).getTime(), outcome: 'MISSED' },
  ]
  const details: Partial<ApiStaffCall> = {
    uuid: call.id, queuedAt: today.toISOString(), answeredAt: today.toISOString(), endedAt: today.toISOString(),
    endedBy: 'CALLER', verifiedAt: today.toISOString(), failedVerifications: 0, agentNotes: 'Nasabah meminta informasi.',
  }
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    if (url.pathname === '/api/calls/CALL-TODAY') {
      await pageTwoReady
      return Response.json({ success: true, data: details })
    }
    if (url.pathname === '/api/calls/CALL-TODAY/events') {
      return Response.json({ success: true, data: [
        { type: 'VERIFIED', detail: 'Identitas sesuai', occurredAt: today.toISOString(), actorType: 'AGENT' },
        { type: 'ENDED', detail: null, occurredAt: new Date(today.getTime() + 60_000).toISOString(), actorType: 'CALLER' },
      ] })
    }
    return Response.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  })

  const user = userEvent.setup()
  view = render(<HistoryPage history={history} now={today.getTime()} />, { container: testContainer })
  const table = screen.getByRole('table')
  expect(screen.queryByLabelText('Filter tanggal')).not.toBeInTheDocument()
  const month = screen.getByRole('combobox', { name: 'Filter bulan' })
  expect(within(month).getAllByRole('option').map((option) => option.textContent)).toEqual([
    'Semua bulan', 'Desember 2026', 'November 2026',
  ])
  expect(within(table).getByText('CALL-OTHER-MONTH')).toBeVisible()

  await user.selectOptions(month, '2026-12')
  expect(within(table).getByText('CALL-OTHER-DAY')).toBeVisible()
  expect(within(table).queryByText('CALL-OTHER-MONTH')).not.toBeInTheDocument()
  await user.type(screen.getByRole('searchbox', { name: 'Cari riwayat' }), 'CALL-TODAY')
  expect(within(table).queryByText('CALL-OTHER-DAY')).not.toBeInTheDocument()
  await user.clear(screen.getByRole('searchbox', { name: 'Cari riwayat' }))

  await user.click(within(table).getByRole('button', { name: 'Lihat detail panggilan CALL-TODAY' }))
  const dialog = screen.getByRole('dialog', { name: 'Detail panggilan' })
  expect(within(dialog).getByText('CALL-TODAY')).toBeVisible()
  expect(within(dialog).getByText('Memuat detail panggilan…')).toBeVisible()
  expect(await within(dialog).findByText('Verifikasi berhasil')).toBeVisible()
  releasePageTwo()
  expect(await within(dialog).findByText('Nasabah meminta informasi.')).toBeVisible()
  expect(within(dialog).getByText('Panggilan berakhir')).toBeVisible()
  expect(within(dialog).queryByRole('link', { name: 'Lihat rekaman' })).not.toBeInTheDocument()
  expect(fetchMock.mock.calls.every(([input]) => !new URL(String(input)).pathname.endsWith('/recording'))).toBe(true)
  await user.click(within(dialog).getByRole('button', { name: 'Tutup' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(month).toHaveValue('2026-12')

  await user.selectOptions(month, '')
  expect(month).toHaveValue('')
  expect(within(table).getByText('CALL-OTHER-MONTH')).toBeVisible()
  await user.click(within(table).getByText('CALL-OTHER-MONTH'))
  const otherDialog = screen.getByRole('dialog', { name: 'Detail panggilan' })
  expect(within(otherDialog).getByText('CALL-OTHER-MONTH')).toBeVisible()
  expect(within(otherDialog).queryByText('Nasabah meminta informasi.')).not.toBeInTheDocument()
  expect(await within(otherDialog).findByText(/Gagal memuat detail panggilan/)).toBeVisible()
  expect(within(otherDialog).getByRole('button', { name: 'Tutup' })).toBeEnabled()
})


it('menampilkan 15 panggilan terbaru secara default dan mengikuti pilihan jumlah tampilan', async () => {
  const now = new Date(2026, 11, 19, 10).getTime()
  const history: CallRecord[] = Array.from({ length: 35 }, (_, index): CallRecord => ({
    id: `CALL-${index + 1}`,
    at: now - index * 86_400_000,
    name: 'Nasabah Uji', detail: 'Tamu', mode: 'GUEST', category: 'GENERAL',
    outcome: 'COMPLETED', verification: 'VERIFIED', durationSeconds: 60,
  })).reverse()

  const user = userEvent.setup()
  view = render(<HistoryPage history={history} now={now} />, { container: testContainer })
  const table = screen.getByRole('table')
  const limit = screen.getByLabelText('Jumlah tampilan')
  const month = screen.getByLabelText('Filter bulan')

  expect(limit).toHaveValue('15')
  expect(screen.getByText('Menampilkan 15 dari 35 panggilan')).toBeVisible()
  expect(within(table).getByText('CALL-1')).toBeVisible()
  expect(within(table).getByText('CALL-15')).toBeVisible()
  expect(within(table).queryByText('CALL-16')).not.toBeInTheDocument()
  await user.selectOptions(limit, '30')
  expect(screen.getByText('Menampilkan 30 dari 35 panggilan')).toBeVisible()
  expect(within(table).getByText('CALL-30')).toBeVisible()
  expect(within(table).queryByText('CALL-31')).not.toBeInTheDocument()

  await user.selectOptions(month, '2026-11')
  expect(screen.getByText('Menampilkan 16 dari 16 panggilan')).toBeVisible()
  expect(within(table).queryByText('CALL-1')).not.toBeInTheDocument()
  expect(within(table).getByText('CALL-35')).toBeVisible()
  await user.selectOptions(limit, '15')
  expect(screen.getByText('Menampilkan 15 dari 16 panggilan')).toBeVisible()
  await user.selectOptions(limit, 'all')
  expect(screen.getByText('Menampilkan 16 dari 16 panggilan')).toBeVisible()
  await user.selectOptions(month, '')
  expect(screen.getByText('Menampilkan 35 dari 35 panggilan')).toBeVisible()
  expect(within(table).getByText('CALL-1')).toBeVisible()
  expect(within(table).getByText('CALL-35')).toBeVisible()
})
