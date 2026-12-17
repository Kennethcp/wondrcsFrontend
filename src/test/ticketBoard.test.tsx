import { render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TicketBoard } from '../components/organisms/escalation/TicketBoard'
import type { EscalationTicket } from '../types'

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
  render(<TicketBoard tickets={[ticket]} now={3000} onAssign={vi.fn()} />)

  const completed = within(screen.getByRole('region', { name: 'Selesai' }))
  expect(completed.getByText(ticket.subject)).toBeVisible()
  expect(completed.getByText('Agent Dua')).toBeVisible()
  expect(completed.queryByRole('button', { name: /pindahkan/i })).not.toBeInTheDocument()
  expect(within(screen.getByRole('region', { name: 'Lewat SLA' })).queryByText(ticket.subject)).not.toBeInTheDocument()
})
