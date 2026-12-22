import { render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import type { ApiStaff, ApiStaffCall } from '../api/types'
import App from '../App'
import { saveWorkspaceSession } from '../lib/workspaceSession'
import type { Session } from '../lib/staffApi'

vi.mock('../hooks/useDashboardAlerts', () => ({
  useDashboardAlerts: () => ({ alerts: [], connected: false }),
}))
vi.mock('../hooks/useSupervisorLive', () => ({
  useSupervisorLive: () => {
    const resource = { data: undefined, loading: false, error: null, reload: vi.fn() }
    return { snapshot: resource, tickets: resource, callbacks: resource }
  },
}))

function CurrentUrl() {
  const { pathname, search } = useLocation()
  return <output aria-label="URL aktif">{pathname + search}</output>
}

const session: Session = {
  token: 'supervisor-test',
  expiresAt: new Date(Date.now() + 900_000).toISOString(),
  staff: { id: 30, fullName: 'Supervisor Uji', role: 'SUPERVISOR', agent: null },
}

function staff(id: number, fullName: string, isActive = true): ApiStaff {
  return { id, fullName, email: `agent${id}@test.local`, role: 'AGENT', isActive, lastLoginAt: null, agent: null }
}

function call(uuid: string, agentId: number | null, at: string, status: ApiStaffCall['status'] = 'ENDED'): ApiStaffCall {
  return {
    uuid, agentId, queuedAt: at, status, callerType: 'GUEST', customerId: null, deviceId: 'test',
    guestName: 'Nasabah Uji', guestPhone: '081234567890', callReason: 'GENERAL',
    verificationStatus: 'VERIFIED', failedVerifications: 0, verifiedBy: null, verifiedAt: null,
    answeredAt: status === 'ENDED' ? at : null, endedAt: status === 'ONGOING' ? null : at,
    durationSec: status === 'ENDED' ? 60 : null, endedBy: 'AGENT', agentNotes: null, candidateType: null,
  }
}

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined
let fetchMock: MockInstance<typeof fetch>
let releaseSecondPage: () => void
let secondPage: Promise<void>

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  fetchMock = vi.spyOn(globalThis, 'fetch')
  secondPage = new Promise<void>((resolve) => { releaseSecondPage = resolve })
})

afterEach(() => {
  view?.unmount()
  saveWorkspaceSession(null)
  testContainer.remove()
  releaseSecondPage()
  fetchMock.mockRestore()
})

it('menampilkan menu supervisor, riwayat semua halaman, filter Agent dan detail panggilan', async () => {
  const first = Array.from({ length: 100 }, (_, index) => call(
    `CALL-${index + 1}`, 1, '2026-12-19T08:00:00.000Z', index < 17 ? 'ENDED' : 'ONGOING',
  ))
  const old = { ...call('CALL-OLD', 2, '2026-11-19T08:00:00.000Z'), agentNotes: 'Catatan dari Agent Dua.' }
  const unassigned = call('CALL-MISSED', null, '2026-12-18T08:00:00.000Z', 'MISSED')
  const agents = [staff(1, 'Agent Satu'), ...Array.from({ length: 99 }, (_, index) => staff(index + 3, `Agent ${index + 3}`)), staff(2, 'Agent Dua', false)]
  const entries = [...first, unassigned, old]
  const callPages: { page: number; pageSize: number }[] = []
  const staffPages: number[] = []

  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    const page = Number(url.searchParams.get('page'))
    const pageSize = Number(url.searchParams.get('pageSize'))
    if (url.pathname === '/api/calls') {
      callPages.push({ page, pageSize })
      if (page === 7 && pageSize === 15) await secondPage
      return Response.json({ success: true, data: { items: entries.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: entries.length } })
    }
    if (url.pathname === '/api/staff') {
      staffPages.push(page)
      expect(url.searchParams.get('role')).toBe('AGENT')
      expect(pageSize).toBe(100)
      return Response.json({ success: true, data: { items: agents.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: agents.length } })
    }
    if (url.pathname === '/api/calls/CALL-OLD') return Response.json({ success: true, data: old })
    if (url.pathname === '/api/calls/CALL-OLD/events') {
      return Response.json({ success: true, data: [{ type: 'ENDED', actorType: 'AGENT', detail: null, occurredAt: old.queuedAt }] })
    }
    return Response.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  })

  const user = userEvent.setup()
  saveWorkspaceSession(session)
  view = render(
    <MemoryRouter initialEntries={['/supervisor/riwayat']}><App /><CurrentUrl /></MemoryRouter>,
    { container: testContainer },
  )
  expect(await screen.findByRole('heading', { name: 'Riwayat panggilan' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Riwayat' })).toHaveAttribute('aria-current', 'page')
  await screen.findByText('Menampilkan 15 panggilan yang sudah dimuat')
  await waitFor(() => expect(staffPages).toEqual([1]))
  expect(callPages).toEqual([{ page: 1, pageSize: 15 }])
  const table = screen.getByRole('table')
  const filter = screen.getByRole('combobox', { name: 'Filter Agent' })
  expect(await within(filter).findByRole('option', { name: 'Agent Satu' })).toBeInTheDocument()
  expect(within(filter).queryByRole('option', { name: 'Agent Dua' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Muat Agent lainnya' }))
  expect(await within(filter).findByRole('option', { name: 'Agent Dua' })).toBeInTheDocument()
  expect(within(table).getByRole('columnheader', { name: 'Agent CS' })).toBeVisible()
  expect(within(table).getByText('CALL-1').closest('tr')).toHaveTextContent('Agent Satu')
  expect(within(table).queryByText('CALL-16')).not.toBeInTheDocument()
  expect(within(table).queryByText('CALL-18')).not.toBeInTheDocument()
  expect(staffPages).toEqual([1, 2])

  await user.selectOptions(filter, '2')
  await waitFor(() => expect(callPages).toContainEqual({ page: 7, pageSize: 15 }))
  releaseSecondPage()
  expect(await screen.findByText('Menampilkan 1 dari 1 panggilan')).toBeVisible()
  expect(callPages.every((request) => request.pageSize === 15)).toBe(true)
  const filteredTable = screen.getByRole('table')
  expect(within(filteredTable).getByText('CALL-OLD').closest('tr')).toHaveTextContent('Agent Dua')
  expect(within(filteredTable).queryByText('CALL-1')).not.toBeInTheDocument()
  await user.selectOptions(screen.getByRole('combobox', { name: 'Filter bulan' }), '2026-12')
  expect(await screen.findByText('Tidak ada panggilan yang cocok.')).toBeVisible()
  await user.selectOptions(screen.getByRole('combobox', { name: 'Filter bulan' }), '2026-11')
  await user.click(await screen.findByRole('button', { name: 'Lihat detail panggilan CALL-OLD' }))
  const dialog = screen.getByRole('dialog', { name: 'Detail panggilan' })
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/supervisor/riwayat/CALL-OLD?agent=2&month=2026-11')
  expect(within(dialog).getByText('Agent Dua')).toBeVisible()
  expect(await within(dialog).findByText('Catatan dari Agent Dua.')).toBeVisible()
  expect(await within(dialog).findByText('Panggilan berakhir')).toBeVisible()
  await user.click(within(dialog).getByRole('button', { name: 'Tutup' }))
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/supervisor/riwayat?agent=2&month=2026-11')

  await user.selectOptions(screen.getByRole('combobox', { name: 'Filter bulan' }), '')
  await user.selectOptions(filter, 'unassigned')
  expect((await screen.findByText('CALL-MISSED')).closest('tr')).toHaveTextContent('Belum ditugaskan')
  await user.selectOptions(filter, '')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Jumlah tampilan' }), 'all')
  expect(await screen.findByText('Menampilkan 19 dari 19 panggilan')).toBeVisible()
  expect(screen.getByText('CALL-OLD')).toBeVisible()
  await user.type(screen.getByRole('searchbox', { name: 'Cari riwayat' }), 'Agent Dua')
  expect(await screen.findByText('Menampilkan 1 dari 1 panggilan')).toBeVisible()
  expect(screen.getByText('CALL-OLD')).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).not.toHaveTextContent('Agent Dua')
})


it('membuka detail dari URL langsung di luar 15 panggilan terbaru dan mempertahankan filter', async () => {
  const old = { ...call('DEEP-CALL', 2, '2026-11-19T08:00:00.000Z'), agentNotes: 'Detail dari tautan langsung.' }
  const requested = [] as string[]
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input))
    requested.push(url.pathname)
    if (url.pathname === '/api/calls') return Response.json({ success: true, data: { items: [], page: 1, pageSize: 15, total: 0 } })
    if (url.pathname === '/api/staff') return Response.json({ success: true, data: { items: [], page: 1, pageSize: 100, total: 0 } })
    if (url.pathname === '/api/staff/2') return Response.json({ success: true, data: staff(2, 'Agent Dua') })
    if (url.pathname === '/api/calls/DEEP-CALL') return Response.json({ success: true, data: old })
    if (url.pathname === '/api/calls/DEEP-CALL/events') return Response.json({ success: true, data: [] })
    return Response.json({ success: false, error: { code: 'NOT_FOUND' } }, { status: 404 })
  })
  saveWorkspaceSession(session)
  view = render(<MemoryRouter initialEntries={['/supervisor/riwayat/DEEP-CALL?month=2026-11&limit=30']}><App /><CurrentUrl /></MemoryRouter>, { container: testContainer })
  const dialog = await screen.findByRole('dialog', { name: 'Detail panggilan' })
  expect(await within(dialog).findByText('Detail dari tautan langsung.')).toBeVisible()
  expect(await within(dialog).findByText('Agent Dua')).toBeVisible()
  expect(requested.filter((path) => path === '/api/calls/DEEP-CALL')).toHaveLength(1)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Tutup' }))
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/supervisor/riwayat?month=2026-11&limit=30')
  expect(screen.getByLabelText('Filter bulan')).toHaveValue('2026-11')
  expect(screen.getByLabelText('Jumlah tampilan')).toHaveValue('30')
})
