import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { MAX_VERIFY_ATTEMPTS } from '../../../hooks/useAgentConsole'
import { checkBirthDate, formatBirthDateInput, validateText } from '../../../utilities/validation'
import type { CallSession, GuestAnswers } from '../../../types'
import { Button, Card, Divider, TextInput } from '../../atoms'
import { Field } from '../../molecules'

const EMPTY_ANSWERS: GuestAnswers = { phone: '', birthDate: '', motherName: '' }

export function GuestVerificationCard({ call, onVerify, pending = false, disabled = false }: { call: CallSession; onVerify: (answers: GuestAnswers) => void; pending?: boolean; disabled?: boolean }) {
  const id = useId()
  const [answers, setAnswers] = useState<GuestAnswers>(EMPTY_ANSWERS)
  const [touched, setTouched] = useState<Partial<Record<keyof GuestAnswers, boolean>>>({})

  const used = call.attempts.length
  const locked = !call.verified && used >= MAX_VERIFY_ATTEMPTS
  const inputDisabled = locked || pending || disabled
  const current = Math.min(used + 1, MAX_VERIFY_ATTEMPTS)
  const left = MAX_VERIFY_ATTEMPTS - used
  const lastFailedIndex = call.attempts.findLastIndex((a) => !a.ok)
  const lastFailed = lastFailedIndex >= 0 ? call.attempts[lastFailedIndex] : undefined
  const birth = checkBirthDate(answers.birthDate)
  const phoneError = validateText(answers.phone.replace(/\D/g, ''), 'Nomor HP', 20)
  const nameError = validateText(answers.motherName, 'Nama ibu kandung', 100)
  const birthError = birth.state === 'invalid' ? birth.message : birth.state !== 'valid' ? 'Lengkapi tanggal lahir dengan format DD/MM/YYYY yang valid.' : undefined
  const valid = !phoneError && !nameError && !birthError
  const displayPhoneError = touched.phone ? phoneError : undefined
  const displayNameError = touched.motherName ? nameError : undefined
  const displayBirthError = birth.state === 'invalid' || touched.birthDate && birth.state !== 'valid' ? birthError : undefined

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (inputDisabled || !valid) return
    onVerify(answers)
    setAnswers(EMPTY_ANSWERS)
    setTouched({})
  }

  const touch = (key: keyof GuestAnswers) => setTouched((previous) => ({ ...previous, [key]: true }))
  const set = (key: keyof GuestAnswers) => (e: ChangeEvent<HTMLInputElement>) => {
    setAnswers((a) => ({ ...a, [key]: e.target.value }))
    touch(key)
  }

  return (
    <Card className="gap-5 p-4 pt-5 sm:p-8 sm:pt-7" labelledBy={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="text-[22px] leading-7.5 font-bold">
          Verifikasi identitas tamu
        </h2>
        <p className="mt-1.5 text-sm leading-5.25 text-ink-soft">
          Jawaban dicocokkan langsung ke Core Banking. Tidak ada data sensitif yang disimpan di database CS.
        </p>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm leading-5 font-bold">
            {locked ? 'Verifikasi terkunci' : `Percobaan ${current} dari ${MAX_VERIFY_ATTEMPTS}`}
          </p>
          <p className={`text-[13px] leading-5 font-medium ${locked ? 'text-[#b42318]' : 'text-[#f08b4a]'}`}>
            {locked ? 'Tidak ada kesempatan tersisa' : `Sisa ${left} kesempatan`}
          </p>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2" aria-hidden="true">
          {Array.from({ length: MAX_VERIFY_ATTEMPTS }, (_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full ${
                i < used ? 'bg-[#e5484d]' : i === used && !locked ? 'bg-orange' : 'bg-[#ededed]'
              }`}
            />
          ))}
        </div>
      </div>

      {lastFailed && (
        <div role="alert" className="rounded-2xl bg-[#fde8e8] px-4 py-3 text-[13px] leading-4.5 text-[#b42318]">
          <p className="font-bold">
            {locked ? `${MAX_VERIFY_ATTEMPTS} kali gagal — verifikasi gagal` : `Percobaan ${lastFailedIndex + 1} gagal`}
          </p>
          <p className="mt-0.5">
            {locked
              ? 'Aksi protektif terkunci. Alert sudah dikirim ke Security & Fraud Watchlist Supervisor.'
              : `${lastFailed.reason} dengan Core Banking. Minta nasabah mengulang.`}
          </p>
        </div>
      )}

      <form onSubmit={submit} noValidate className="flex flex-col gap-4.5">
        <Field label="Nomor HP terdaftar" htmlFor={`${id}-phone`} error={displayPhoneError}>
          <TextInput
            id={`${id}-phone`}
            inputMode="tel"
            autoComplete="off"
            placeholder="08xx xxxx xxxx"
            value={answers.phone}
            onChange={set('phone')}
            onBlur={() => touch('phone')}
            aria-invalid={Boolean(displayPhoneError)}
            aria-describedby={displayPhoneError ? `${id}-phone-error` : undefined}
            disabled={inputDisabled}
          />
        </Field>
        <Field
          label="Tanggal lahir"
          htmlFor={`${id}-dob`}
          error={displayBirthError}
        >
          <div className="relative">
            <TextInput
              id={`${id}-dob`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="DD/MM/YYYY"
              maxLength={10}
              value={answers.birthDate}
              onChange={(e) => setAnswers((a) => ({ ...a, birthDate: formatBirthDateInput(e.target.value) }))}
              onBlur={() => touch('birthDate')}
              disabled={inputDisabled}
              aria-invalid={Boolean(displayBirthError)}
              aria-describedby={`${id}-dob-hint${displayBirthError ? ` ${id}-dob-error` : ''}`}
              className={`pr-28 tabular-nums sm:pr-36 ${birth.state === 'invalid' ? 'border-[#e5484d]' : ''}`}
            />
            <span
              id={`${id}-dob-hint`}
              className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] sm:right-4 sm:text-[13px] font-medium ${
                birth.state === 'valid' ? 'text-[#1b7a50]' : 'text-ink-soft'
              }`}
            >
              {birth.state === 'valid' ? birth.readable : answers.birthDate ? 'DD/MM/YYYY' : ''}
            </span>
          </div>
        </Field>
        <Field label="Nama ibu kandung" htmlFor={`${id}-mother`} error={displayNameError}>
          <TextInput
            id={`${id}-mother`}
            autoComplete="off"
            placeholder="Nama lengkap ibu kandung"
            value={answers.motherName}
            onChange={set('motherName')}
            onBlur={() => touch('motherName')}
            aria-invalid={Boolean(displayNameError)}
            aria-describedby={displayNameError ? `${id}-mother-error` : undefined}
            disabled={inputDisabled}
          />
        </Field>
        <p className="text-xs text-ink-soft" aria-live="polite">{pending ? 'Sedang mencocokkan jawaban…' : valid ? 'Jawaban siap dicocokkan.' : 'Isi ketiga jawaban sebelum dicocokkan.'}</p>
        <Button type="submit" variant="primary" size="lg" disabled={inputDisabled || !valid} className="mt-3.5 w-full">
          {pending ? 'Memverifikasi…' : 'Verifikasi'}
        </Button>
      </form>

      <Divider className="mt-2" />
      <div>
        <p className="text-sm leading-5 font-bold">Setelah {MAX_VERIFY_ATTEMPTS} kali gagal</p>
        <p className="mt-1 text-[13px] leading-5 text-ink-soft">
          Panggilan tetap berjalan, tetapi semua aksi protektif terkunci dan alert verifikasi gagal dikirim ke
          Security & Fraud Watchlist Supervisor.
        </p>
        <p className="mt-4 text-xs leading-4.5 font-medium text-[#8c8c8c]">Data yang dikirim: hasil cocok ya/tidak saja.</p>
      </div>
    </Card>
  )
}
