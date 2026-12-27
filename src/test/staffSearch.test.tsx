import { cleanup, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ApiStaff } from '../api/types'
import { StaffManagementPage } from '../pages/admin/StaffManagementPage'

const member = (id: number, fullName: string, role: ApiStaff['role'], code?: string): ApiStaff => ({
  id, fullName, email: `staf${id}@dev.local`, role, isActive: true, lastLoginAt: null,
  agent: code ? { employeeCode: code, availability: 'AVAILABLE', statusChangedAt: '2026-12-23T04:00:00Z' } : null,
})
const directory = [
  member(1, 'Admin Uji', 'ADMIN'),
  member(2, 'Supervisor Uji', 'SUPERVISOR'),
  ...Array.from({ length: 23 }, (_, index) => member(index + 3, `Agent Uji ${index + 1}`, 'AGENT', `AGT-${index + 1}`)),
]
let requests: URLSearchParams[]

beforeEach(() => {
  requests = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const params = new URL(String(input), window.location.origin).searchParams
    requests.push(params)
    const q = params.get('q') ?? ''
    const found = directory.filter((item) => (!params.get('role') || item.role === params.get('role')) &&
      // Like the backend: employee codes match only in the case they are stored in.
      (item.fullName.toLowerCase().includes(q.toLowerCase()) || Boolean(item.agent?.employeeCode.includes(q))))
    const page = Number(params.get('page'))
    return Response.json({ success: true, data: { items: found.slice((page - 1) * 20, page * 20), page, pageSize: 20, total: found.length } })
  })
})
afterEach(cleanup)

function Url() {
  return <output aria-label="URL">{useLocation().search}</output>
}
async function open(url = '/admin/staf') {
  render(<MemoryRouter initialEntries={[url]}><StaffManagementPage currentStaffId={1} /><Url /></MemoryRouter>)
  await screen.findByRole('list', { name: 'Daftar akun staf' })
  return userEvent.setup()
}
const rows = () => within(screen.getByRole('list', { name: 'Daftar akun staf' })).getAllByRole('listitem')

it('mencari agent di seluruh data dengan satu request setelah selesai mengetik', async () => {
  const user = await open('/admin/staf?page=2')
  expect(rows()).toHaveLength(5)
  requests = []
  await user.type(screen.getByRole('searchbox', { name: 'Cari staf' }), 'Agent Uji 7')
  await waitFor(() => expect(rows()).toHaveLength(1))
  expect(screen.getByText('Agent Uji 7')).toBeVisible()
  expect(screen.getByText('1 staf ditemukan')).toBeVisible()
  expect(requests.filter((params) => params.get('q')).map((params) => [params.get('q'), params.get('page')])).toEqual([['Agent Uji 7', '1']])
  expect(screen.getByLabelText('URL')).toBeEmptyDOMElement()
})

it('menemukan kode agent yang diketik dengan huruf kecil', async () => {
  const user = await open()
  await user.type(screen.getByRole('searchbox', { name: 'Cari staf' }), 'agt-23')
  await waitFor(() => expect(rows()).toHaveLength(1))
  expect(screen.getByText('AGT-23')).toBeVisible()
})

it('memfilter peran dari halaman pertama dan menggabungkannya dengan pencarian', async () => {
  const user = await open('/admin/staf?page=2')
  await user.click(screen.getByRole('radio', { name: 'Supervisor' }))
  await waitFor(() => expect(rows()).toHaveLength(1))
  expect(screen.getByLabelText('URL')).toHaveTextContent('?role=SUPERVISOR')

  await user.type(screen.getByRole('searchbox', { name: 'Cari staf' }), 'agent')
  expect(await screen.findByText('Tidak ada staf yang cocok dengan “agent” pada peran Supervisor.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus filter' }))
  await waitFor(() => expect(rows()).toHaveLength(20))
  expect(screen.getByRole('searchbox', { name: 'Cari staf' })).toHaveValue('')
})

it('tidak menawarkan penonaktifan akun sendiri', async () => {
  await open()
  expect(screen.queryByRole('button', { name: 'Nonaktifkan Admin Uji' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Nonaktifkan Supervisor Uji' })).toBeEnabled()
})

it('membuat akun agent tanpa mengisi kode, lalu menampilkan kode dari sistem', async () => {
  const user = await open()
  const listing = vi.mocked(globalThis.fetch).getMockImplementation()!
  let body: unknown
  vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
    if (init?.method !== 'POST') return listing(input, init)
    body = JSON.parse(String(init.body))
    return Response.json({ success: true, data: member(90, 'Agent Baru', 'AGENT', 'AGT-000090') })
  })
  await user.click(screen.getByRole('button', { name: 'Tambah akun' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByLabelText('Kode agent')).toBeDisabled()
  await user.type(dialog.getByLabelText('Nama lengkap'), 'Agent Baru')
  await user.type(dialog.getByLabelText('Email staf'), 'baru@dev.local')
  await user.type(dialog.getByLabelText('Password'), 'Rahasia-uji-123')
  await user.click(dialog.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Akun berhasil dibuat. Kode agent: AGT-000090')).toBeVisible()
  expect(body).toEqual({ fullName: 'Agent Baru', email: 'baru@dev.local', role: 'AGENT', password: 'Rahasia-uji-123' })
})
