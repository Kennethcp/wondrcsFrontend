import { render, screen, waitFor } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LoginForm } from '../components/organisms/auth/LoginForm'
import { MiniTicketForm } from '../components/organisms/call/MiniTicketForm'
import { StaffManagementPage } from '../pages/admin/StaffManagementPage'

let container: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'))
  view = undefined
})

afterEach(() => {
  view?.unmount()
  container.remove()
  vi.restoreAllMocks()
})

it('login mengoreksi email secara langsung dan hanya mengirim kredensial valid setelah persetujuan', async () => {
  const login = vi.fn(async () => undefined)
  const user = userEvent.setup()
  view = render(<LoginForm onLogin={login} />, { container })
  const email = screen.getByLabelText('Email staf')
  const password = screen.getByLabelText('Password')
  const submit = screen.getByRole('button', { name: 'Masuk' })
  await user.click(screen.getByRole('checkbox'))
  await user.type(email, 'alamat-salah')
  expect(email).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByText('Format email staf tidak valid.')).toBeVisible()
  await user.type(password, 'password-uji')
  expect(submit).toBeDisabled()
  await user.clear(email)
  await user.type(email, 'agent@dev.local')
  expect(email).toHaveAttribute('aria-invalid', 'false')
  expect(submit).toBeEnabled()
  await user.click(submit)
  expect(login).toHaveBeenCalledExactlyOnceWith({ identifier: 'agent@dev.local', password: 'password-uji' })
})

it('Mini-Ticket tidak mengirim subjek kosong dan mengaktifkan kembali tombol saat dikoreksi', async () => {
  const onSubmit = vi.fn()
  const user = userEvent.setup()
  view = render(<MiniTicketForm callUuid="CALL-UJI" defaults={{ category: 'GENERAL', subject: 'Keluhan nasabah' }} titleId="mini-ticket-test" onSubmit={onSubmit} onCancel={vi.fn()} />, { container })
  const subject = screen.getByRole('textbox', { name: 'Subjek' })
  const submit = screen.getByRole('button', { name: 'Buat tiket' })
  await user.clear(subject)
  expect(screen.getByText('Subjek wajib diisi.')).toBeVisible()
  expect(submit).toBeDisabled()
  expect(onSubmit).not.toHaveBeenCalled()
  await user.type(subject, 'Keluhan valid')
  await user.click(submit)
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ category: 'GENERAL', subject: 'Keluhan valid', publicNote: '', internalNote: '' })
})

it('Admin memvalidasi form sesuai peran dan mengirim payload staf yang sama', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => Response.json({ success: true, data: init?.method === 'POST' ? {} : { items: [], page: 1, pageSize: 20, total: 0 } }))
  const user = userEvent.setup()
  view = render(<MemoryRouter><StaffManagementPage currentStaffId={1} /></MemoryRouter>, { container })
  await user.click(screen.getByRole('button', { name: 'Tambah akun' }))
  const submit = screen.getByRole('button', { name: 'Simpan' })
  expect(submit).toBeDisabled()
  await user.type(screen.getByLabelText('Nama lengkap'), 'Staf Uji')
  await user.type(screen.getByLabelText('Email staf'), 'staf@dev.local')
  await user.type(screen.getByLabelText('Password'), '1234')
  expect(screen.getByText('Password minimal 8 karakter.')).toBeVisible()
  await user.type(screen.getByLabelText('Password'), '5678')
  expect(submit).toBeEnabled() // The server generates the employee code.
  await user.selectOptions(screen.getByLabelText('Peran'), 'SUPERVISOR')
  expect(submit).toBeEnabled()
  await user.click(submit)
  await waitFor(() => expect(screen.getByText('Perubahan staf berhasil disimpan.')).toBeVisible())
  const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
  expect(post).toBeDefined()
  expect(JSON.parse(String(post?.[1]?.body))).toEqual({ fullName: 'Staf Uji', email: 'staf@dev.local', role: 'SUPERVISOR', password: '12345678' })
})

it('Admin membatalkan penambahan staf tanpa mengirim perubahan', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ success: true, data: { items: [], page: 1, pageSize: 20, total: 0 } }))
  const user = userEvent.setup()
  view = render(<MemoryRouter><StaffManagementPage currentStaffId={1} /></MemoryRouter>, { container })
  await screen.findByText('Belum ada data staf.')
  await user.click(screen.getByRole('button', { name: 'Tambah akun' }))
  await user.type(screen.getByLabelText('Nama lengkap'), 'Staf Batal')
  await user.click(screen.getByRole('button', { name: 'Batal' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByText('Belum ada data staf.')).toBeVisible()
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
})

it('Admin menampilkan error API dan mempertahankan input apabila staf gagal disimpan', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => init?.method === 'POST'
    ? Response.json({ success: false, error: { code: 'INTERNAL_ERROR' } }, { status: 500 })
    : Response.json({ success: true, data: { items: [], page: 1, pageSize: 20, total: 0 } }))
  const user = userEvent.setup()
  view = render(<MemoryRouter><StaffManagementPage currentStaffId={1} /></MemoryRouter>, { container })
  await screen.findByText('Belum ada data staf.')
  await user.click(screen.getByRole('button', { name: 'Tambah akun' }))
  await user.type(screen.getByLabelText('Nama lengkap'), 'Staf Gagal Uji')
  await user.type(screen.getByLabelText('Email staf'), 'gagal@dev.local')
  await user.selectOptions(screen.getByLabelText('Peran'), 'SUPERVISOR')
  await user.type(screen.getByLabelText('Password'), 'password-uji')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi gangguan di server')
  expect(screen.getByRole('dialog')).toBeVisible()
  expect(screen.getByLabelText('Nama lengkap')).toHaveValue('Staf Gagal Uji')
  expect(screen.getByRole('button', { name: 'Simpan' })).toBeEnabled()
  expect(screen.queryByText('Perubahan staf berhasil disimpan.')).not.toBeInTheDocument()
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
})
