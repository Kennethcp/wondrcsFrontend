import { useId, useState } from 'react'
import { categoryLabel } from '../../../utilities/labels'
import type { EscalationTicket, TeamAgent } from '../../../types'
import { Avatar, Button, Pill, type PillTone } from '../../atoms'
import { DataNotice, Modal } from '../../molecules'

export type AssignableAgent = {
  agent: TeamAgent
  status: string
  statusTone: PillTone
  openTickets: number
}

/** Pick the staff member who owns a ticket (assign or reassign). Remount per ticket. */
export function AssignTicketModal({
  ticket,
  agents,
  onConfirm,
  onClose,
  pending = false,
  agentsLoading = false,
  agentsError = null,
  onRetryAgents = () => {},
}: {
  ticket: EscalationTicket | null
  agents: AssignableAgent[]
  onConfirm: (agentId: string) => void
  onClose: () => void
  pending?: boolean
  agentsLoading?: boolean
  agentsError?: string | null
  onRetryAgents?: () => void
}) {
  const id = useId()
  const [choice, setChoice] = useState(ticket?.assigneeId ?? '')
  const reassign = Boolean(ticket?.assigneeId)

  return (
    <Modal open={ticket !== null} onClose={() => { if (!pending) onClose() }} labelledBy={id} className="max-w-130">
      {ticket && (
        <form
          className="flex max-h-[85vh] flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (!pending && !agentsLoading && choice && choice !== ticket.assigneeId) onConfirm(choice)
          }}
        >
          <div className="px-7 pt-7 pb-4">
            <h2 id={id} className="text-xl leading-7 font-bold">
              {reassign ? 'Pindahkan tiket' : 'Tugaskan staf'}
            </h2>
            <p className="mt-1 text-[13px] leading-5 text-ink-soft">
              <span className="font-bold text-ink">{ticket.id}</span> · {categoryLabel(ticket.category)} · {ticket.subject}
            </p>
          </div>
          <div role="radiogroup" aria-label="Pilih staf" className="min-h-0 flex-1 overflow-y-auto px-7">
            <DataNotice loading={agentsLoading} error={agentsError} onRetry={onRetryAgents} what="daftar agent" />
            {!agentsLoading && !agentsError && agents.length === 0 && <p className="py-3 text-sm text-ink-soft">Tidak ada agent yang tersedia.</p>}
            <ul className="flex flex-col gap-2">
              {agents.map(({ agent, status, statusTone, openTickets }) => {
                const current = agent.id === ticket.assigneeId
                return (
                  <li key={agent.id}>
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition has-[:checked]:bg-[#f4f8cf] has-[:checked]:ring-[#6b7410] ${
                        current ? 'ring-hairline' : 'ring-transparent hover:bg-surface'
                      }`}
                    >
                      <input
                        type="radio"
                        name="assignee"
                        value={agent.id}
                        checked={choice === agent.id}
                        disabled={pending || agentsLoading}
                        onChange={() => setChoice(agent.id)}
                        className="size-4 accent-[#6b7410]"
                      />
                      <Avatar initials={agent.initials} size="sm" tone={agent.tone} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm leading-5 font-bold">
                          {agent.name} {current && <span className="font-medium text-ink-soft">(saat ini)</span>}
                        </span>
                        <span className="block text-xs leading-4.5 text-ink-soft">
                          {agent.code ?? agent.id} · {openTickets} tiket aktif
                        </span>
                      </span>
                      <Pill tone={statusTone}>{status}</Pill>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="flex justify-end gap-2 border-t border-hairline px-7 pt-4 pb-7">
            <Button onClick={onClose} disabled={pending}>Batal</Button>
            <Button type="submit" variant="primary" disabled={pending || agentsLoading || !choice || choice === ticket.assigneeId || !agents.some(({ agent }) => agent.id === choice)}>
              {pending ? 'Memproses penugasan…' : reassign ? 'Pindahkan' : 'Tugaskan'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
