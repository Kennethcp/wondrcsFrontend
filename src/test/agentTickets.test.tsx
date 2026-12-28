import { act, render, renderHook, screen, waitFor } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { listMyCallsSince, listRecentCalls } from '../api/endpoints'
import { useAgentConsole } from '../hooks/useAgentConsole'
import { TicketsPage } from '../pages/TicketsPage'
import { request, toAgentTicket, type Session, type TicketDto } from '../utilities/api/staffApi'

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), disconnect: vi.fn() }),
}))
vi.mock('../utilities/api/staffApi', { spy: true })
vi.mock('../api/endpoints', { spy: true })

const session: Session = {
  token: 'test-token',
  expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}

const first: TicketDto = {
  ticketNumber: 'T-01',
  category: 'GENERAL',
  status: 'CREATED',
  subject: 'Tiket pertama',
  customer: null,
  callUuid: null,
  createdAt: '2026-12-16T00:00:00Z',
}
const second: TicketDto = { ...first, ticketNumber: 'T-02', subject: 'Tiket kedua' }
const updated: TicketDto = { ...second, status: 'IN_PROGRESS' }
const api = vi.mocked(request)

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount' | 'rerender'> | undefined
let unmountHook: (() => void) | undefined
let hookContainer: HTMLDivElement

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  unmountHook = undefined
  hookContainer = document.body.appendChild(document.createElement('div'))
  api.mockReset()
  vi.mocked(listMyCallsSince).mockReset()
  vi.mocked(listMyCallsSince).mockResolvedValue({ calls: [], complete: true })
  vi.mocked(listRecentCalls).mockReset()
  vi.mocked(listRecentCalls).mockResolvedValue({ calls: [], complete: true, total: 0 })
  api.mockResolvedValueOnce({ items: [first, second], total: 2 })
})

afterEach(() => {
  view?.unmount()
  unmountHook?.()
  hookContainer.remove()
  testContainer.remove()
  api.mockReset()
  vi.mocked(listMyCallsSince).mockReset()
  vi.mocked(listRecentCalls).mockReset()
})

async function renderConsole() {
  const { result, unmount } = renderHook(() => useAgentConsole(session), { container: hookContainer })
  unmountHook = unmount
  await waitFor(() => expect(result.current.state.tickets).toHaveLength(2))
  api.mockClear()
  return result
}

it('menampilkan tiket Dibuat milik agent dari beberapa halaman API tanpa mengubah penugasan', async () => {
  const owned = { ...first, createdBy: 2, assignedTo: { id: 1, fullName: 'Agent Uji' } }
  const unassignedByOther = { ...second, createdBy: 2, assignedTo: null }
  const ownUnassigned = { ...first, ticketNumber: 'T-03', createdBy: 1, assignedTo: null }
  api.mockReset()
  api
    .mockResolvedValueOnce({ items: [owned, unassignedByOther], total: 101 })
    .mockResolvedValueOnce({ items: [ownUnassigned], total: 101 })

  const { result, unmount } = renderHook(() => useAgentConsole(session, true, undefined, 'CREATED'), { container: hookContainer })
  unmountHook = unmount
  await waitFor(() => expect(result.current.ticketPageItems.map((ticket) => ticket.id)).toEqual(['T-01', 'T-03']))
  expect(result.current.ticketList).toMatchObject({ total: 2, page: 1, pageSize: 6 })
  expect(api.mock.calls.map(([path]) => path)).toEqual([
    '/api/tickets?page=1&pageSize=100&status=CREATED',
    '/api/tickets?page=2&pageSize=100&status=CREATED',
  ])
})

it('memuat detail tiket kedua tanpa memindahkannya ke urutan pertama', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(updated)
  await act(async () => { await result.current.actions.openTicket(second.ticketNumber) })
  expect(result.current.state.tickets.map(({ id, status }) => [id, status])).toEqual([
    ['T-01', 'CREATED'], ['T-02', 'IN_PROGRESS'],
  ])
})

it('menampilkan status proses detail tiket sampai request selesai', async () => {
  const result = await renderConsole()
  let finish!: (value: TicketDto) => void
  api.mockImplementationOnce(() => new Promise<TicketDto>((resolve) => { finish = resolve }))
  let operation!: Promise<boolean>

  act(() => { operation = result.current.actions.openTicket(second.ticketNumber) })
  expect(result.current.pendingActions.get(`ticket:${second.ticketNumber}`)).toBe('detail')
  expect(await result.current.actions.openTicket(second.ticketNumber)).toBe(false)
  await act(async () => {
    finish(updated)
    await operation
  })
  expect(result.current.pendingActions.has(`ticket:${second.ticketNumber}`)).toBe(false)
})

it('memperingatkan Agent dan membatalkan penyimpanan jika status sudah berubah', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(updated)
  await act(async () => {
    expect(await result.current.actions.updateTicket('T-02', 'CREATED', 'IN_PROGRESS')).toBe(false)
  })
  expect(api).toHaveBeenCalledExactlyOnceWith('/api/tickets/:ticketNo', session.token, 'GET', undefined, undefined, { params: { ticketNo: 'T-02' } })
  expect(result.current.error).toContain('Status tiket T-02 sudah berubah')
  expect(result.current.state.tickets[1]).toMatchObject({ id: 'T-02', status: 'IN_PROGRESS' })
})

it('menyimpan perubahan ketika status tiket masih sesuai dengan tampilan Agent', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(second).mockResolvedValueOnce(updated)
  await act(async () => {
    expect(await result.current.actions.updateTicket('T-02', 'CREATED', 'IN_PROGRESS')).toBe(true)
  })
  expect(api).toHaveBeenNthCalledWith(2, '/api/tickets/:ticketNo', session.token, 'PATCH', { status: 'IN_PROGRESS' }, undefined, { params: { ticketNo: 'T-02' } })
  expect(result.current.state.tickets[1]?.status).toBe('IN_PROGRESS')
  expect(result.current.error).toBeNull()
})

it('membatalkan perubahan status jika tiket sudah ditugaskan ke Agent lain', async () => {
  const result = await renderConsole()
  const assignedTo = { id: 2, fullName: 'Agent Dua' }
  api.mockResolvedValueOnce({ ...second, assignedTo })

  await act(async () => {
    expect(await result.current.actions.updateTicket('T-02', 'CREATED', 'IN_PROGRESS')).toBe(false)
  })

  expect(api).toHaveBeenCalledExactlyOnceWith('/api/tickets/:ticketNo', session.token, 'GET', undefined, undefined, { params: { ticketNo: 'T-02' } })
  expect(result.current.error).toContain('ditangani oleh Agent Dua')
  expect(result.current.state.tickets[1]).toMatchObject({ id: 'T-02', assignedTo })
})

it('menonaktifkan tombol Selesaikan hanya untuk Agent yang tidak ditugaskan', async () => {
  const result = await renderConsole()
  const ticket = toAgentTicket({ ...updated, assignedTo: { id: 2, fullName: 'Agent Dua' } })
  const props = { tickets: [ticket], actions: result.current.actions, notify: vi.fn() }
  view = render(<TicketsPage {...props} staffId={1} />, { container: testContainer })
  const { rerender } = view

  expect(screen.getByText(/Penanggung jawab: Agent Dua/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Selesaikan' })).toBeDisabled()

  rerender(<TicketsPage {...props} staffId={2} />)
  expect(screen.getByRole('button', { name: 'Selesaikan' })).toBeEnabled()
})
