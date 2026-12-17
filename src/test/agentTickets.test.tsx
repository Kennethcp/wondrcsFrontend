import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { useAgentConsole } from '../hooks/useAgentConsole'
import { TicketsPage } from '../pages/TicketsPage'
import { request, toTicket, type Session, type TicketDto } from '../lib/staffApi'

vi.mock('socket.io-client', () => ({
  io: () => ({ on: vi.fn(), disconnect: vi.fn() }),
}))
vi.mock('../lib/staffApi', { spy: true })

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

beforeEach(() => {
  api.mockReset()
  api.mockResolvedValueOnce({ items: [], total: 0 })
  api.mockResolvedValueOnce({ items: [first, second], total: 2 })
})

async function renderConsole() {
  const { result } = renderHook(() => useAgentConsole(session))
  await waitFor(() => expect(result.current.state.tickets).toHaveLength(2))
  api.mockClear()
  return result
}

it('memuat detail tiket kedua tanpa memindahkannya ke urutan pertama', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(updated)
  await act(async () => { await result.current.actions.openTicket(second.ticketNumber) })
  expect(result.current.state.tickets.map(({ id, status }) => [id, status])).toEqual([
    ['T-01', 'CREATED'], ['T-02', 'IN_PROGRESS'],
  ])
})

it('memperingatkan Agent dan membatalkan penyimpanan jika status sudah berubah', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(updated)
  await act(async () => {
    expect(await result.current.actions.updateTicket('T-02', 'CREATED', 'IN_PROGRESS')).toBe(false)
  })
  expect(api).toHaveBeenCalledExactlyOnceWith('/api/tickets/T-02', session.token)
  expect(result.current.error).toContain('Status tiket T-02 sudah berubah')
  expect(result.current.state.tickets[1]).toMatchObject({ id: 'T-02', status: 'IN_PROGRESS' })
})

it('menyimpan perubahan ketika status tiket masih sesuai dengan tampilan Agent', async () => {
  const result = await renderConsole()
  api.mockResolvedValueOnce(second).mockResolvedValueOnce(updated)
  await act(async () => {
    expect(await result.current.actions.updateTicket('T-02', 'CREATED', 'IN_PROGRESS')).toBe(true)
  })
  expect(api).toHaveBeenNthCalledWith(2, '/api/tickets/T-02', session.token, 'PATCH', { status: 'IN_PROGRESS' })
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

  expect(api).toHaveBeenCalledExactlyOnceWith('/api/tickets/T-02', session.token)
  expect(result.current.error).toContain('ditangani oleh Agent Dua')
  expect(result.current.state.tickets[1]).toMatchObject({ id: 'T-02', assignedTo })
})

it('menonaktifkan tombol Selesaikan hanya untuk Agent yang tidak ditugaskan', async () => {
  const result = await renderConsole()
  const ticket = toTicket({ ...updated, assignedTo: { id: 2, fullName: 'Agent Dua' } })
  const props = { tickets: [ticket], actions: result.current.actions, notify: vi.fn() }
  const { rerender } = render(<TicketsPage {...props} staffId={1} />)

  expect(screen.getByText(/Penanggung jawab: Agent Dua/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Selesaikan' })).toBeDisabled()

  rerender(<TicketsPage {...props} staffId={2} />)
  expect(screen.getByRole('button', { name: 'Selesaikan' })).toBeEnabled()
})
