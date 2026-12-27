import { cleanup, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ApiStaffTicketDetail } from '../api/types'
import type { SupervisorLive } from '../hooks/useSupervisorLive'
import { TicketSlaPage } from '../pages/supervisor/TicketSlaPage'

const now = Date.parse('2026-12-19T08:00:00.000Z')
const event = (patch: Partial<ApiStaffTicketDetail['events'][number]>): ApiStaffTicketDetail['events'][number] => ({
  type: 'CREATED', fromStatus: null, toStatus: null, actorType: 'AGENT', actorId: 7, actorName: 'Rina Putri',
  isPublic: false, message: null, occurredAt: '2026-12-18T01:00:00.000Z', ...patch,
})
const base: ApiStaffTicketDetail = {
  ticketNumber: 'TKT-01', subject: 'Kartu tertelan ATM', category: 'CARD_REPLACEMENT', priority: 'URGENT', status: 'IN_PROGRESS',
  callUuid: 'call-1', customer: { cif: 'CIF-00123456', fullName: 'Nasabah Uji' }, contactPhone: '081234567890',
  createdBy: 7, assignedTo: { id: 1, fullName: 'Budi' }, resolutionNotes: null,
  slaDueAt: '2026-12-20T00:00:00.000Z', overdue: false, resolvedAt: null,
  createdAt: '2026-12-18T01:00:00.000Z', updatedAt: '2026-12-18T03:00:00.000Z',
  description: 'Kartu tertelan di ATM kantor cabang.',
  events: [
    event({}),
    event({ type: 'STATUS_CHANGED', fromStatus: 'CREATED', toStatus: 'IN_PROGRESS', actorType: 'SYSTEM', actorName: null, occurredAt: '2026-12-18T02:00:00.000Z' }),
    event({ type: 'INTERNAL_NOTE', message: 'Sudah dicek ke cabang.', occurredAt: '2026-12-18T03:00:00.000Z' }),
  ],
}

let ticket: ApiStaffTicketDetail
let failing: boolean
let requests: string[]
const reload = vi.fn()

beforeEach(() => {
  ticket = structuredClone(base)
  failing = false
  requests = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { pathname } = new URL(String(input), window.location.origin)
    requests.push(`${init?.method ?? 'GET'} ${pathname}`)
    if (failing) return Response.json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } }, { status: 404 })
    if (init?.method === 'PATCH') ticket = { ...ticket, assignedTo: { id: 2, fullName: 'Sari' } }
    return Response.json({ success: true, data: ticket })
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  reload.mockReset()
})

function Address() {
  const { pathname, search } = useLocation()
  return <output aria-label="URL">{pathname + search}</output>
}

function open(url: string, items: ApiStaffTicketDetail[] = [ticket]) {
  const empty = { data: undefined, loading: false, error: null, reload }
  const roster = [{ id: 2, fullName: 'Sari', employeeCode: 'AG-2', availability: 'AVAILABLE', statusChangedAt: '2026-12-19T07:00:00.000Z', currentCallUuid: null }]
  const live = {
    snapshot: { ...empty, data: { snapshot: { agents: { roster } }, receivedAt: now } },
    callbacks: empty,
    tickets: { ...empty, data: { items } },
  } as unknown as SupervisorLive
  render(<MemoryRouter initialEntries={[url]}><TicketSlaPage live={live} now={now} notify={vi.fn()} /><Address /></MemoryRouter>)
}
const detail = () => screen.findByRole('dialog', { name: 'Detail tiket' })

it('membuka detail dari kartu dan mempertahankan filter setelah ditutup', async () => {
  open('/supervisor/tiket-sla?category=CARD_REPLACEMENT')
  const card = screen.getByRole('button', { name: /Lihat detail TKT-01/ })
  await userEvent.click(card)
  const dialog = within(await detail())
  expect(screen.getByLabelText('URL')).toHaveTextContent('/supervisor/tiket-sla?category=CARD_REPLACEMENT&ticket=TKT-01')

  expect(await dialog.findByText('Prioritas mendesak')).toBeVisible()
  expect(dialog.getByText('Kartu tertelan di ATM kantor cabang.')).toBeVisible()
  expect(dialog.getByText('CIF •••• 3456 · 0812 •••• 7890')).toBeVisible()
  const people = within(dialog.getByRole('region', { name: 'Orang terkait' }))
  expect(people.getByText('Rina Putri')).toBeVisible()
  expect(people.getByText('Budi')).toBeVisible()
  expect(dialog.getByRole('link', { name: 'Lihat detail panggilan' })).toHaveAttribute('href', '/supervisor/riwayat/call-1')

  const events = within(dialog.getByRole('list', { name: 'Riwayat tiket' })).getAllByRole('listitem')
  expect(events).toHaveLength(3)
  expect(events[0]).toHaveTextContent(/Catatan internal.*Rina Putri \(Agent\).*Internal · hanya staf.*Sudah dicek ke cabang\./)
  expect(events[1]).toHaveTextContent(/Status diubah.*Dibuat → Diproses.*Sistem/)

  await userEvent.click(dialog.getByRole('button', { name: 'Tutup' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('URL')).toHaveTextContent(/category=CARD_REPLACEMENT$/)
  expect(card).toHaveFocus()
})

it('tombol Pindahkan pada kartu tidak ikut membuka detail', async () => {
  open('/supervisor/tiket-sla')
  await userEvent.click(screen.getByRole('button', { name: /Pindahkan TKT-01/ }))
  expect(screen.getByRole('dialog', { name: 'Pindahkan tiket' })).toBeVisible()
  expect(screen.queryByRole('dialog', { name: 'Detail tiket' })).not.toBeInTheDocument()
  expect(requests).toEqual([])
})

it('memindahkan tiket dari detail yang dibuka lewat alamat lalu memuat ulang detailnya', async () => {
  open('/supervisor/tiket-sla?ticket=TKT-01', [])
  const dialog = within(await detail())
  await userEvent.click(await dialog.findByRole('button', { name: 'Pindahkan ke staf lain' }))
  const assign = within(screen.getByRole('dialog', { name: 'Pindahkan tiket' }))
  await userEvent.click(assign.getByRole('radio', { name: /Sari/ }))
  await userEvent.click(assign.getByRole('button', { name: 'Pindahkan' }))
  expect(await dialog.findByText('Sari')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Pindahkan tiket' })).not.toBeInTheDocument())
  expect(requests).toEqual(['GET /api/tickets/TKT-01', 'PATCH /api/tickets/TKT-01', 'GET /api/tickets/TKT-01'])
  expect(reload).toHaveBeenCalledOnce()
})

it.each([['COMPLETED', 'Selesai'], ['CANCELLED', 'Dibatalkan']] as const)('tiket %s hanya bisa dilihat', async (status, label) => {
  ticket = { ...ticket, status, callUuid: null, resolutionNotes: 'Kartu baru sudah dikirim.' }
  open('/supervisor/tiket-sla?ticket=TKT-01', [])
  const dialog = within(await detail())
  expect(await dialog.findByText(label)).toBeVisible()
  expect(dialog.getByText('Kartu baru sudah dikirim.')).toBeVisible()
  expect(dialog.getByText('Tiket ini tidak berasal dari panggilan.')).toBeVisible()
  expect(dialog.queryByRole('button', { name: /Pindahkan|Tugaskan/ })).not.toBeInTheDocument()
})

it('menampilkan pesan dan tombol coba lagi saat detail gagal dimuat', async () => {
  failing = true
  open('/supervisor/tiket-sla?ticket=TKT-99')
  const dialog = within(await detail())
  const retry = await dialog.findByRole('button', { name: /coba lagi/i })
  failing = false
  await userEvent.click(retry)
  expect(await dialog.findByText('Kartu tertelan ATM')).toBeVisible()
})
