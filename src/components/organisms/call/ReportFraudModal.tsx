import { useId, useState } from 'react'
import { MAX_FRAUD_SUMMARY, validateText } from '../../../utilities/validation'
import { CALLER_MODE_LABEL, categoryLabel } from '../../../utilities/labels'
import type { Caller } from '../../../types'
import { Avatar, Button, TextArea } from '../../atoms'
import { Field, Modal } from '../../molecules'

// Same layout as "Modal Blokir Kartu" of "Agent – Blokir Kartu Instan".

const MAX_LENGTH = MAX_FRAUD_SUMMARY

export function ReportFraudModal({
  open,
  caller,
  onCancel,
  onSubmit,
  pending = false,
}: {
  open: boolean
  caller: Caller
  onCancel: () => void
  /** Resolves true when the report was saved; the modal then closes. */
  onSubmit: (summary: string) => Promise<boolean>
  pending?: boolean
}) {
  return (
    <Modal open={open} onClose={() => { if (!pending) onCancel() }} labelledBy="fraud-title" className="max-w-140">
      {/* Remount the form each time it opens so it starts empty. */}
      {open && <ReportFraudForm caller={caller} onCancel={onCancel} onSubmit={onSubmit} />}
    </Modal>
  )
}

function ReportFraudForm({
  caller,
  onCancel,
  onSubmit,
}: {
  caller: Caller
  onCancel: () => void
  onSubmit: (summary: string) => Promise<boolean>
}) {
  const id = useId()
  const [summary, setSummary] = useState('')
  const [sending, setSending] = useState(false)
  const [touched, setTouched] = useState(false)
  const trimmed = summary.trim()
  const error = validateText(summary, 'Ringkasan laporan', MAX_LENGTH)
  const displayError = touched ? error : undefined

  return (
    <form
      className="flex flex-col p-4 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault()
        if (error || sending) return
        setSending(true)
        try {
          await onSubmit(trimmed)
        } finally {
          setSending(false)
        }
      }}
    >
      <h2 id="fraud-title" className="text-2xl leading-8 font-bold">
        Laporkan fraud
      </h2>
      <p className="mt-1.5 text-sm leading-5 text-ink-soft">
        Laporan dicatat di panggilan ini dan langsung masuk ke Security & Fraud Watchlist Supervisor.
      </p>

      <div className="mt-5.5 flex items-center gap-4 rounded-[18px] bg-surface p-4">
        <Avatar initials={caller.initials} size="lg" tone={caller.mode === 'GUEST' ? 'purple' : 'mint'} />
        <div className="min-w-0">
          <p className="truncate text-[15px] leading-5.5 font-bold">{caller.name}</p>
          <p className="mt-0.5 truncate text-[13px] leading-4.5 text-ink-soft">
            {[
              CALLER_MODE_LABEL[caller.mode],
              // A guest not yet verified is shown by call reason only, not the number they typed.
              ...(caller.mode === 'GUEST' && !caller.identified ? [] : [caller.maskedCif, caller.maskedPhone]),
              categoryLabel(caller.category),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <Field label="Ringkasan laporan" htmlFor={`${id}-summary`} error={displayError} extra={<span className="text-xs leading-4 text-ink-soft">(wajib)</span>}>
          <TextArea
            id={`${id}-summary`}
            data-autofocus
            value={summary}
            onChange={(e) => { setSummary(e.target.value); setTouched(true) }}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(displayError)}
            placeholder="Contoh: Nasabah menerima telepon mengaku petugas bank dan sudah memberikan OTP. Ada transfer Rp2.500.000 yang tidak dikenali."
            aria-describedby={`${id}-hint${displayError ? ` ${id}-summary-error` : ''}`}
            maxLength={MAX_LENGTH}
            required
            disabled={sending}
            className="h-32"
          />
          <div id={`${id}-hint`} className="flex justify-between gap-3 text-xs leading-4 text-ink-soft">
            <span>Tulis apa yang terjadi, kapan, dan transaksi yang dicurigai.</span>
            <span className="shrink-0 tabular-nums">
              {summary.length}/{MAX_LENGTH}
            </span>
          </div>
        </Field>
      </div>

      <p className="mt-4 rounded-2xl bg-[#ffe9da] px-4 py-3 text-[13px] leading-5 text-[#8a3d0f]">
        Laporan tidak bisa ditarik kembali oleh Agent. Jika kartu nasabah masih aktif, blokir kartunya juga.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6">
        <Button variant="outline" size="lg" onClick={onCancel} disabled={sending}>
          Batal
        </Button>
        <Button type="submit" variant="danger" size="lg" disabled={Boolean(error) || sending}>
          {sending ? 'Mengirim…' : 'Kirim laporan'}
        </Button>
      </div>
    </form>
  )
}
