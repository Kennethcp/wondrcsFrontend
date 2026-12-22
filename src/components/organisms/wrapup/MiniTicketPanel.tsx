import { useState } from 'react'
import type { NewTicket } from '../../../hooks/useAgentConsole'
import type { CallSession } from '../../../types'
import { Button, Heading, Pill } from '../../atoms'
import { MiniTicketForm, type MiniTicketDefaults } from '../call'

/** Right column of the wrap-up: the Mini-Ticket form, or the tickets already created. */
export function MiniTicketPanel({
  call,
  defaults,
  onCreate,
  pending = false,
  disabled = false,
}: {
  call: CallSession
  defaults: MiniTicketDefaults
  onCreate: (ticket: NewTicket) => Promise<boolean>
  pending?: boolean
  disabled?: boolean
}) {
  const [formKey, setFormKey] = useState(0)
  const [formOpen, setFormOpen] = useState(call.ticketIds.length === 0)

  return (
    <section className={`rounded-[20px] min-w-0 bg-white px-4 py-5 shadow-card sm:px-8 sm:py-7 xl:sticky xl:top-6 ${formOpen ? 'xl:min-h-200' : ''}`}>
      {formOpen ? (
        <MiniTicketForm
          key={formKey}
          titleId="wrap-ticket-title"
          callUuid={call.uuid}
          defaults={defaults}
          pending={pending}
          disabled={disabled}
          onCancel={() => setFormOpen(false)}
          onSubmit={async (ticket) => {
            if (await onCreate(ticket)) setFormOpen(false)
          }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <Heading size="xl">Mini-Ticket</Heading>
          {call.ticketIds.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {call.ticketIds.map((tid) => (
                <li key={tid} className="flex items-center justify-between rounded-2xl bg-surface px-4 py-3">
                  <span className="text-sm font-bold">{tid}</span>
                  <Pill tone="soft">Dibuat</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm leading-5 text-ink-soft">
              Tidak ada tiket untuk panggilan ini. Buat Mini-Ticket jika masalah belum selesai.
            </p>
          )}
          <Button
            variant="primary"
            disabled={disabled || pending}
            onClick={() => {
              setFormKey((k) => k + 1)
              setFormOpen(true)
            }}
          >
            {call.ticketIds.length > 0 ? 'Buat tiket lain' : 'Buat Mini-Ticket'}
          </Button>
        </div>
      )}
    </section>
  )
}
