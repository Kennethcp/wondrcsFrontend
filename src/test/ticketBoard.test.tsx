import { MemoryRouter } from 'react-router'
import { render, screen, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ApiStaffTicket } from '../api/types'
import { TicketBoard } from '../components/organisms/escalation/TicketBoard'
import type { SupervisorLive } from '../hooks/useSupervisorLive'
import { TicketSlaPage } from '../pages/supervisor/TicketSlaPage'
import type { EscalationTicket } from '../types'

let onAssign: ReturnType<typeof vi.fn<(ticket: EscalationTicket) => void>>
let notify: ReturnType<typeof vi.fn<(message: string) => void>>
let reload: ReturnType<typeof vi.fn<() => void>>
let user: ReturnType<typeof userEvent.setup>

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  onAssign = vi.fn()
  notify = vi.fn()
  reload = vi.fn()
  user = userEvent.setup()
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  onAssign.mockReset()
  notify.mockReset()
  reload.mockReset()
})

it('menampilkan tiket selesai di kolom Selesai meskipun sudah melewati SLA', () => {
  const ticket: EscalationTicket = {
    id: 'T-01',
    category: 'GENERAL',
    subject: 'Permintaan sudah ditangani',
    status: 'COMPLETED',
    assigneeId: '2',
    assigneeName: 'Agent Dua',
    dueAt: 1000,
    completedAt: 2000,
  }
  view = render(<TicketBoard tickets={[ticket]} now={3000} onAssign={onAssign} />, { container: testContainer })

  const completed = within(screen.getByRole('region', { name: 'Selesai' }))
  expect(completed.getByText(ticket.subject)).toBeVisible()
  expect(completed.getByText('Agent Dua')).toBeVisible()
  expect(completed.queryByRole('button', { name: /pindahkan/i })).not.toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Lewat SLA' })).queryByText(ticket.subject)).not.toBeInTheDocument()
})

it('memberikan area scroll terpisah pada setiap kolom tiket', () => {
  const tickets: EscalationTicket[] = [
    ...Array.from({ length: 12 }, (_, index): EscalationTicket => ({
      id: `T-${index + 1}`,
      category: 'GENERAL',
      subject: `Tiket ${index + 1}`,
      status: 'CREATED',
      dueAt: 5000,
    })),
    { id: 'T-13', category: 'GENERAL', subject: 'Tiket selesai', status: 'COMPLETED', dueAt: 1000, completedAt: 2000 },
  ]
  view = render(<TicketBoard tickets={tickets} now={3000} onAssign={onAssign} />, { container: testContainer })

  const unassigned = screen.getByRole('list', { name: 'Daftar tiket Belum ditugaskan' })
  const completed = screen.getByRole('list', { name: 'Daftar tiket Selesai' })
  expect(unassigned).toHaveClass('overflow-y-auto', 'overscroll-y-contain')
  expect(completed).toHaveClass('overflow-y-auto', 'overscroll-y-contain')
  expect(unassigned).toHaveAttribute('tabindex', '0')
  expect(within(unassigned).getAllByRole('listitem')).toHaveLength(12)
  expect(within(completed).getAllByRole('listitem')).toHaveLength(1)
  expect(screen.getByRole('region', { name: 'Belum ditugaskan' })).toContainElement(unassigned)
  expect(screen.getByRole('region', { name: 'Selesai' })).toContainElement(completed)
})

it('mencari tiket dari beberapa kolom dan menggabungkan pencarian dengan filter kategori', async () => {
  const ticket: ApiStaffTicket = {
    ticketNumber: 'TKT-01',
    subject: 'Kendala masuk aplikasi',
    category: 'LOGIN_ISSUE',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    callUuid: null,
    customer: null,
    contactPhone: null,
    createdBy: null,
    assignedTo: { id: 1, fullName: 'Rina Putri' },
    resolutionNotes: null,
    slaDueAt: '2026-12-20T00:00:00.000Z',
    overdue: false,
    resolvedAt: null,
    createdAt: '2026-12-19T00:00:00.000Z',
    updatedAt: '2026-12-19T00:00:00.000Z',
  }
  const items: ApiStaffTicket[] = [
    ticket,
    { ...ticket, ticketNumber: 'TKT-02', subject: 'Kartu debit rusak', category: 'CARD_REPLACEMENT' },
    { ...ticket, ticketNumber: 'TKT-03', subject: 'Informasi produk', category: 'GENERAL', status: 'COMPLETED', assignedTo: { id: 2, fullName: 'Budi' } },
  ]
  const emptyResource = { data: undefined, loading: false, error: null, reload }
  const live: SupervisorLive = {
    snapshot: emptyResource,
    callbacks: emptyResource,
    tickets: { ...emptyResource, data: { items } },
  }
  view = render(<MemoryRouter><TicketSlaPage live={live} now={Date.parse('2026-12-19T08:00:00.000Z')} notify={notify} /></MemoryRouter>, { container: testContainer })

  const search = screen.getByRole('searchbox', { name: 'Cari tiket' })
  await user.type(search, ' tkt-02 ')
  expect(screen.getByText('TKT-02')).toBeVisible()
  expect(screen.queryByText('TKT-01')).not.toBeInTheDocument()
  expect(screen.getByText('1 tiket ditemukan')).toBeVisible()

  await user.clear(search)
  await user.type(search, 'debit rusak')
  expect(screen.getByText('TKT-02')).toBeVisible()
  await user.clear(search)
  await user.type(search, 'penggantian kartu')
  expect(screen.getByText('TKT-02')).toBeVisible()

  await user.clear(search)
  await user.type(search, 'RINA')
  expect(screen.getByText('2 tiket ditemukan')).toBeVisible()
  await user.click(screen.getByRole('radio', { name: 'Masalah login' }))
  expect(screen.getByText('TKT-01')).toBeVisible()
  expect(screen.queryByText('TKT-02')).not.toBeInTheDocument()

  await user.clear(search)
  await user.type(search, 'tidak cocok')
  expect(screen.getByText('0 tiket ditemukan')).toBeVisible()
  await user.clear(search)
  await user.click(screen.getByRole('radio', { name: 'Semua kategori' }))
  expect(screen.getByText('3 tiket')).toBeVisible()
  expect(within(screen.getByRole('region', { name: 'Selesai' })).getByText('TKT-03')).toBeVisible()
})
