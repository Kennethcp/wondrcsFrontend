import { MemoryRouter } from 'react-router'
import { render, screen } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ApiDashboardSnapshot } from '../api/types'
import type { SupervisorLive } from '../hooks/useSupervisorLive'
import { WallboardPage } from '../pages/supervisor/WallboardPage'
import { AgentStatusGrid } from '../components/organisms/wallboard/AgentStatusGrid'
import { floorView } from '../utilities/supervisor'
import type { FloorAgent } from '../types'

const available: FloorAgent = {
  id: 'agent-1', name: 'Agent Satu', initials: 'AS', tone: 'mint',
  status: 'AVAILABLE', since: 0,
}
const offline: FloorAgent = {
  ...available, id: 'agent-2', name: 'Agent Dua', initials: 'AD', status: 'OFFLINE',
}

let onForceOffline: ReturnType<typeof vi.fn<(agentId: string) => void>>
let user: ReturnType<typeof userEvent.setup>

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  onForceOffline = vi.fn()
  user = userEvent.setup()
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  onForceOffline.mockReset()
})

it('memfilter agent dan memilih agent yang tepat untuk paksa offline', async () => {
  view = render(<MemoryRouter><AgentStatusGrid views={[floorView(available, 1000), floorView(offline, 1000)]} onForceOffline={onForceOffline} /></MemoryRouter>, { container: testContainer })

  expect(screen.getByRole('button', { name: 'Paksa offline Agent Dua' })).toBeDisabled()
  await user.click(screen.getByRole('radio', { name: /tersedia/i }))
  expect(screen.queryByText('Agent Dua')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Paksa offline Agent Satu' }))
  expect(onForceOffline).toHaveBeenCalledExactlyOnceWith('agent-1')

  await user.click(screen.getByRole('radio', { name: /istirahat/i }))
  expect(screen.getByText('Tidak ada agent dengan status istirahat.')).toBeVisible()
})


it('Supervisor dapat membatalkan dialog paksa offline tanpa memanggil API mutasi', async () => {
  const now = Date.now()
  const snapshot: ApiDashboardSnapshot = {
    queue: { emergency: 0, standard: 0, averageWaitSec: 0, longestWaitSec: 0, emergencySlaBreached: false, calls: [] },
    activeCalls: 0,
    today: { total: 0, ended: 0, missed: 0, cancelled: 0, failed: 0, abandonedRatePct: 0, averageHandleSec: null, averageAnswerSec: { emergency: null, standard: null } },
    agents: { counts: { AVAILABLE: 1, BUSY: 0, WRAP_UP: 0, AWAY: 0, OFFLINE: 0 }, roster: [{ id: 1, fullName: 'Agent Satu', employeeCode: 'AGT-01', availability: 'AVAILABLE', statusChangedAt: new Date(now).toISOString(), currentCallUuid: null }] },
    tickets: { open: 0, overdue: 0, unassigned: 0 }, generatedAt: new Date(now).toISOString(),
  }
  const empty = { data: undefined, loading: false, error: null, reload: vi.fn() }
  const live: SupervisorLive = { snapshot: { ...empty, data: { snapshot, receivedAt: now } }, tickets: empty, callbacks: empty }
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  view = render(<MemoryRouter><WallboardPage live={live} canCancel={false} queue={[]} now={now} notify={vi.fn()} /></MemoryRouter>, { container: testContainer })
  await user.click(screen.getByRole('button', { name: 'Paksa offline Agent Satu' }))
  expect(screen.getByRole('alertdialog')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batal' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Paksa offline Agent Satu' })).toBeEnabled()
  expect(fetchMock).not.toHaveBeenCalled()
  expect(live.snapshot.reload).not.toHaveBeenCalled()
})
