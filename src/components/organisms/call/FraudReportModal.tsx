import { useId, useState } from 'react'
import { Button, TextArea } from '../../atoms'
import { Field, Modal } from '../../molecules'

const MAX_SUMMARY = 500

/** Fraud report of the active call (POST /api/calls/:uuid/fraud-report); the Supervisor is alerted live. */
export function FraudReportModal({
  open,
  onCancel,
  onSubmit,
}: {
  open: boolean
  onCancel: () => void
  /** Resolves true when the report was recorded. */
  onSubmit: (summary: string) => Promise<boolean>
}) {
  return (
    <Modal open={open} onClose={onCancel} labelledBy="fraud-title" className="max-w-140">
      {/* Remount on every open so the form starts empty. */}
      {open && <FraudReportForm onCancel={onCancel} onSubmit={onSubmit} />}
    </Modal>
  )
}

function FraudReportForm({ onCancel, onSubmit }: { onCancel: () => void; onSubmit: (summary: string) => Promise<boolean> }) {
  const id = useId()
  const [summary, setSummary] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  return (
    <form
      className="flex flex-col p-8"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        const text = summary.trim()
        if (!text) {
          setError('Tulis ringkasan kejadian.')
          return
        }
        setPending(true)
        const ok = await onSubmit(text)
        if (!ok) setPending(false)
      }}
    >
      <h2 id="fraud-title" className="text-2xl leading-8 font-bold">
        Laporkan fraud
      </h2>
      <p className="mt-1.5 text-sm leading-5 text-ink-soft">
        Dicatat sebagai FRAUD_REPORTED pada panggilan ini dan langsung muncul di Fraud Watchlist Supervisor.
      </p>

      <div className="mt-6">
        <Field label="Ringkasan kejadian" htmlFor={`${id}-summary`} error={error ?? undefined}>
          <TextArea
            id={`${id}-summary`}
            value={summary}
            maxLength={MAX_SUMMARY}
            onChange={(e) => {
              setSummary(e.target.value)
              if (error) setError(null)
            }}
            placeholder="Mis. nasabah menerima telepon mengaku petugas bank dan memberikan OTP"
            className="h-32"
            aria-invalid={Boolean(error)}
            data-autofocus
          />
        </Field>
        <p className="mt-1.5 text-right text-xs leading-4 font-medium text-ink-soft">
          {summary.length}/{MAX_SUMMARY}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <Button variant="outline" size="lg" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" variant="danger" size="lg" disabled={pending}>
          {pending ? 'Mengirim…' : 'Laporkan'}
        </Button>
      </div>
    </form>
  )
}
