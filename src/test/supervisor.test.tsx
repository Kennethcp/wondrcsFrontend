import { render, screen } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AgentStatusGrid } from '../components/organisms/wallboard/AgentStatusGrid'
import { floorView } from '../lib/supervisor'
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
  view = render(<AgentStatusGrid views={[floorView(available, 1000), floorView(offline, 1000)]} onForceOffline={onForceOffline} />, { container: testContainer })

  expect(screen.getByRole('button', { name: 'Paksa offline Agent Dua' })).toBeDisabled()
  await user.click(screen.getByRole('radio', { name: /tersedia/i }))
  expect(screen.queryByText('Agent Dua')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Paksa offline Agent Satu' }))
  expect(onForceOffline).toHaveBeenCalledExactlyOnceWith('agent-1')

  await user.click(screen.getByRole('radio', { name: /istirahat/i }))
  expect(screen.getByText('Tidak ada agent dengan status istirahat.')).toBeVisible()
})
