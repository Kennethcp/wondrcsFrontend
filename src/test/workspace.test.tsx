import { render, screen } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../App'
import type { Session } from '../utilities/api/staffApi'
import { saveWorkspaceSession } from '../utilities/auth/workspaceSession'

vi.mock('../pages/AgentConsolePage', () => ({
  AgentConsolePage: () => <h1>Konsol Agent</h1>,
}))
vi.mock('../pages/SupervisorDashboardPage', () => ({
  SupervisorDashboardPage: () => <h1>Dashboard Supervisor</h1>,
}))
vi.mock('../pages/AdminPage', () => ({
  AdminPage: () => <h1>Manajemen Staf</h1>,
}))

function CurrentPath() {
  return <output aria-label="URL aktif">{useLocation().pathname}</output>
}

function openWorkspace(path: string, session: Session | null) {
  saveWorkspaceSession(session)
  view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <CurrentPath />
    </MemoryRouter>,
    { container: testContainer },
  )
}

function staffSession(role: Session['staff']['role']): Session {
  return {
    token: 'test-session',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    staff: {
      id: 1,
      fullName: 'Staf Uji',
      role,
      agent: role === 'AGENT'
        ? { employeeCode: 'AGT-01', availability: 'AVAILABLE', statusChangedAt: new Date().toISOString() }
        : null,
    },
  }
}

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  saveWorkspaceSession(null)
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  saveWorkspaceSession(null)
  localStorage.clear()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

it('meminta login ketika halaman staf dibuka tanpa sesi', () => {
  openWorkspace('/admin/staf', null)
  expect(screen.getByRole('button', { name: 'Masuk' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Manajemen Staf' })).not.toBeInTheDocument()
})

it('mengarahkan supervisor dari halaman agent ke workspace supervisor', async () => {
  openWorkspace('/agent/tiket', staffSession('SUPERVISOR'))
  expect(await screen.findByRole('heading', { name: 'Dashboard Supervisor' })).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/supervisor')
})

it('membuka halaman pertama workspace dari alamat utama', async () => {
  openWorkspace('/', staffSession('ADMIN'))
  expect(await screen.findByRole('heading', { name: 'Manajemen Staf' })).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/admin/staf')
})

it('mengarahkan staf yang sudah login dari halaman login ke workspace-nya', async () => {
  openWorkspace('/login', staffSession('AGENT'))
  expect(await screen.findByRole('heading', { name: 'Konsol Agent' })).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/agent')
})

it('menampilkan halaman 404 untuk alamat yang tidak ada', async () => {
  openWorkspace('/supervisor/tidak-ada', staffSession('SUPERVISOR'))
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Kembali ke workspace' }))
  expect(await screen.findByRole('heading', { name: 'Dashboard Supervisor' })).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/supervisor')
})

it('kembali ke halaman yang diminta setelah login', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ success: true, data: staffSession('AGENT') })))
  openWorkspace('/agent/tiket', null)
  await userEvent.type(await screen.findByLabelText(/email/i), 'agent1@dev.local')
  await userEvent.type(screen.getByLabelText(/password/i), 'rahasia')
  expect(screen.getByRole('button', { name: 'Masuk' })).toBeDisabled()
  await userEvent.click(screen.getByRole('checkbox', { name: /menyetujui pemrosesan data/i }))
  await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
  expect(await screen.findByRole('heading', { name: 'Konsol Agent' })).toBeVisible()
  expect(screen.getByLabelText('URL aktif')).toHaveTextContent('/agent/tiket')
})
