import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import App from '../App'
import type { Session } from '../lib/staffApi'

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
  render(
    <MemoryRouter initialEntries={[path]}>
      <App initialSession={session} />
      <CurrentPath />
    </MemoryRouter>,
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
