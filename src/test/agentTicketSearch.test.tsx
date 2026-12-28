import { cleanup, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AgentConsolePage } from '../pages/AgentConsolePage'
import type { Session, TicketDto } from '../utilities/api/staffApi'

vi.mock('socket.io-client', () => ({ io: () => ({ on: vi.fn(), disconnect: vi.fn() }) }))

const session: Session = {
  token: 'agent-test', expiresAt: '2030-01-01T00:00:00Z',
  staff: { id: 1, fullName: 'Agent Uji', role: 'AGENT', agent: null },
}
const me = { id: 1, fullName: 'Agent Uji' }
const ticket = (ticketNumber: string, patch: Partial<TicketDto> = {}): TicketDto => ({
  ticketNumber, category: 'GENERAL', status: 'CREATED', subject: `Perihal ${ticketNumber}`, customer: null, callUuid: null,
  createdAt: '2026-12-16T00:00:00Z', assignedTo: me, ...patch,
})
let tickets: TicketDto[]
let details: Record<string, TicketDto>
let lists: URLSearchParams[]
let held: Promise<void> | undefined

beforeEach(() => {
  tickets = [ticket('T-01'), ticket('T-02', { subject: 'Kartu tertelan' }), ticket('T-03', { status: 'COMPLETED', subject: 'Kartu rusak' })]
  details = {}
  lists = []
  held = undefined
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const { pathname, searchParams } = new URL(String(input), window.location.origin)
    const ok = (data: unknown) => Response.json({ success: true, data })
    const id = /^\/api\/tickets\/(.+)$/.exec(pathname)?.[1]
    if (id) return ok(details[id] ?? tickets.find((item) => item.ticketNumber === id))
    if (pathname !== '/api/tickets') return ok({ items: [], total: 0, page: 1, pageSize: 15 })
    lists.push(searchParams)
    const statuses = searchParams.getAll('status')
    const q = searchParams.get('q')?.toLowerCase() ?? ''
    const items = tickets.filter((item) => (!statuses.length || statuses.includes(item.status)) && (searchParams.get('assignedTo') !== 'me' || item.assignedTo?.id === 1) && (searchParams.get('unassigned') !== 'true' || !item.assignedTo) && `${item.ticketNumber} ${item.subject} ${item.customer?.fullName ?? ''}`.toLowerCase().includes(q))
    const page = Number(searchParams.get('page'))
    const pageSize = Number(searchParams.get('pageSize'))
    await held
    return ok({ items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize })
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const open = (url: string) => render(<MemoryRouter initialEntries={[url]}><AgentConsolePage session={session} onLogout={vi.fn()} /></MemoryRouter>)
const list = async () => within(await screen.findByRole('region', { name: 'Daftar tiket' }))

it.each(['/agent', '/agent/tiket'])('hanya meminta tiket milik Agent di %s', async (url) => {
  open(url)
  await waitFor(() => expect(lists.length).toBeGreaterThan(0))
  expect(lists.every((params) => (params.get('assignedTo') === 'me' || params.get('unassigned') === 'true') && !params.has('q'))).toBe(true)
})

it('filter Terbuka memuat semua tiket Dibuat, Diproses, dan Butuh konfirmasi milik Agent', async () => {
  const other = { id: 2, fullName: 'Agent Dua' }
  tickets = [
    ticket('T-01', { createdAt: '2026-12-16T01:00:00Z' }),
    ticket('T-02', { createdAt: '2026-12-16T02:00:00Z', status: 'IN_PROGRESS' }),
    ticket('T-03', { createdAt: '2026-12-16T03:00:00Z', status: 'WAITING_CUSTOMER' }),
    ticket('T-04', { createdAt: '2026-12-16T04:00:00Z', assignedTo: null, createdBy: 1 }),
    ticket('T-05', { assignedTo: null, createdBy: 2 }),
    ticket('T-06', { assignedTo: other, createdBy: 1 }),
    ticket('T-07', { status: 'COMPLETED' }),
    ticket('T-08', { status: 'CANCELLED' }),
  ]
  open('/agent/tiket')
  await list()
  const rows = screen.getAllByText(/^Perihal T-/, { selector: 'li span' })
  expect(rows.map((row) => row.textContent)).toEqual(['Perihal T-04', 'Perihal T-03', 'Perihal T-02', 'Perihal T-01'])
  expect(screen.getByText('Menampilkan 4 dari 4 tiket · Halaman 1')).toBeVisible()
})

it('mencari ke server sekali setelah selesai mengetik, dari halaman pertama', async () => {
  tickets.push(...Array.from({ length: 12 }, (_, i) => ticket(`T-1${i}`)))
  open('/agent/tiket?page=2')
  await list()
  const before = lists.length
  await userEvent.type(screen.getByRole('searchbox', { name: 'Cari tiket' }), ' tertelan ')
  await waitFor(async () => expect((await list()).getAllByRole('listitem')).toHaveLength(1))
  expect((await list()).getByText('Kartu tertelan')).toBeVisible()
  const searches = lists.slice(before).filter((params) => params.has('q') && !params.has('unassigned'))
  expect(searches.map((params) => [params.get('q'), params.get('page'), params.get('assignedTo')])).toEqual([['tertelan', '1', 'me']])
})

it('menawarkan pencarian di semua tiket bila filter ini tidak punya hasil', async () => {
  open('/agent/tiket')
  await list()
  const search = screen.getByRole('searchbox', { name: 'Cari tiket' })
  await userEvent.type(search, 'rusak')
  expect(await screen.findByText(/Tidak ada tiket yang cocok dengan “rusak”/)).toBeVisible()
  await userEvent.click(await screen.findByRole('button', { name: 'Cari di semua tiket' }))
  expect((await list()).getByText('Kartu rusak')).toBeVisible()
  expect(search).toHaveValue('rusak')
})

it('memuat 6 tiket per halaman dan mempertahankan daftar saat halaman berikutnya dimuat', async () => {
  tickets = Array.from({ length: 8 }, (_, i) => ticket(`T-${i + 1}`))
  let release!: () => void
  open('/agent/tiket')
  await list()
  const pager = within(screen.getByRole('navigation', { name: 'Halaman daftar tiket' }))
  const rows = () => screen.getAllByText(/^Perihal T-/, { selector: 'li span' })
  expect(rows()).toHaveLength(6)
  expect(pager.getByLabelText('Halaman 1 dari 2')).toBeVisible()

  held = new Promise((resolve) => { release = resolve })
  await userEvent.click(pager.getByRole('button', { name: 'Berikutnya' }))
  expect(rows()).toHaveLength(6)
  expect(pager.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  release()
  expect(await pager.findByLabelText('Halaman 2 dari 2')).toBeVisible()
  expect(rows().map((row) => row.textContent)).toEqual(['Perihal T-7', 'Perihal T-8'])
  expect(pager.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  expect(pager.getByRole('button', { name: 'Sebelumnya' })).toBeEnabled()
})

it('filter Semua memuat tiket semua Agent dan dapat dicari dengan nama nasabah', async () => {
  tickets.push(
    ticket('T-04', { assignedTo: { id: 2, fullName: 'Agent Dua' }, customer: { fullName: 'Nasabah Contoh' }, status: 'IN_PROGRESS' }),
    ticket('T-05', { assignedTo: null }),
  )
  open('/agent/tiket')
  expect((await list()).queryByText('T-04')).not.toBeInTheDocument()
  expect((await list()).queryByText(/Penanggung jawab/)).not.toBeInTheDocument()

  await userEvent.click(within(screen.getByRole('radiogroup', { name: 'Filter status tiket' })).getByRole('radio', { name: 'Semua' }))
  await waitFor(async () => expect((await list()).getAllByRole('listitem')).toHaveLength(5))
  expect(lists.at(-1)?.has('assignedTo')).toBe(false)
  expect((await list()).getByRole('button', { name: /T-01.*Penanggung jawab: Anda/ })).toBeVisible()
  expect((await list()).getByRole('button', { name: /T-05.*Belum ditugaskan/ })).toBeVisible()

  await userEvent.type(screen.getByRole('searchbox', { name: 'Cari tiket' }), 'nasabah contoh')
  await waitFor(async () => expect((await list()).getAllByRole('listitem')).toHaveLength(1))
  expect((await list()).getByRole('button', { name: /T-04.*Penanggung jawab: Agent Dua/ })).toBeVisible()
  expect(lists.at(-1)?.get('q')).toBe('nasabah contoh')
  expect(await screen.findByRole('button', { name: 'Selesaikan' })).toBeDisabled()
})

it('mengosongkan pencarian setelah meninggalkan halaman Ticket', async () => {
  open('/agent/tiket')
  await list()
  await userEvent.type(screen.getByRole('searchbox', { name: 'Cari tiket' }), 'tertelan')
  await userEvent.click(screen.getByRole('link', { name: 'Halaman Utama' }))
  await userEvent.click(await screen.findByRole('link', { name: /T-01/ }))
  expect(screen.getByRole('searchbox', { name: 'Cari tiket' })).toHaveValue('')
  expect((await list()).getByText('T-01')).toBeVisible()
})

it('tidak lagi menampilkan tiket yang sudah dipindahkan ke Agent lain', async () => {
  details['T-01'] = ticket('T-01', { assignedTo: { id: 2, fullName: 'Agent Dua' } })
  open('/agent/tiket')
  await waitFor(async () => expect((await list()).queryByText('T-01')).not.toBeInTheDocument())
  expect((await list()).getByText('T-02')).toBeVisible()
})
