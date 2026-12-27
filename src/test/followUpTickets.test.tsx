import { cleanup, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AgentConsolePage } from '../pages/AgentConsolePage'
import type { Session, TicketDto } from '../utilities/api/staffApi'

vi.mock('socket.io-client', () => ({ io: () => ({ on: vi.fn(), disconnect: vi.fn() }) }))

const session: Session = {
  token: 'agent-test', expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}
const ticket = (ticketNumber: string, status: TicketDto['status'] = 'CREATED'): TicketDto => ({
  ticketNumber, category: 'GENERAL', status, subject: `Perihal ${ticketNumber}`, customer: null, callUuid: null, createdAt: '2026-12-16T00:00:00Z',
})
const tickets = [ticket('T-01'), ticket('T-02', 'WAITING_CUSTOMER'), ticket('T-03', 'IN_PROGRESS')]
let details: string[]

beforeEach(() => {
  details = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const { pathname, searchParams } = new URL(String(input), window.location.origin)
    const ok = (data: unknown) => Response.json({ success: true, data })
    const id = /^\/api\/tickets\/(.+)$/.exec(pathname)?.[1]
    if (id) {
      details.push(id)
      return ok(tickets.find((item) => item.ticketNumber === id))
    }
    const statuses = searchParams.getAll('status')
    const items = pathname === '/api/tickets' ? tickets.filter((item) => !statuses.length || statuses.includes(item.status)) : []
    return ok({ items, total: items.length, page: 1, pageSize: 15 })
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function Address() {
  const { pathname, search } = useLocation()
  return <output aria-label="URL">{pathname + search}</output>
}
const open = (url: string) => render(<MemoryRouter initialEntries={[url]}><AgentConsolePage session={session} onLogout={vi.fn()} /><Address /></MemoryRouter>)
const current = async () => {
  const list = await screen.findByRole('region', { name: 'Daftar tiket' })
  return within(list).getAllByRole('button').find((item) => item.getAttribute('aria-current') === 'true')
}

it('membuka tiket yang ditekan di Beranda pada halaman Ticket', async () => {
  open('/agent')
  await userEvent.click(await screen.findByRole('link', { name: /T-02/ }))
  expect(screen.getByLabelText('URL')).toHaveTextContent('/agent/tiket?ticket=T-02')
  expect(await current()).toHaveTextContent('T-02')
  await waitFor(() => expect(details).toEqual(['T-02']))
})

it('mempertahankan pilihan tiket di alamat dan menghapusnya saat filter diganti', async () => {
  open('/agent/tiket?ticket=T-03')
  expect(await current()).toHaveTextContent('T-03')
  await userEvent.click(screen.getByRole('button', { name: /T-01/ }))
  expect(screen.getByLabelText('URL')).toHaveTextContent('/agent/tiket?ticket=T-01')
  expect(await current()).toHaveTextContent('T-01')
  await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Filter status tiket' })).getByRole('radio', { name: /Butuh konfirmasi/ }))
  await waitFor(() => expect(screen.getByLabelText('URL')).toHaveTextContent('/agent/tiket?status=WAITING_CUSTOMER'))
  await waitFor(async () => expect(await current()).toHaveTextContent('T-02'))
})
