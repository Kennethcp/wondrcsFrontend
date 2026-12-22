import { useId, useState, type FormEvent } from 'react'
import { errorMessage } from '../../../api/http'
import { validateStaffEmail, validateStaffPassword } from '../../../utilities/validation'
import { Button } from '../../atoms'

// Login card of "Login Page - Final".

export type LoginCredentials = {
  identifier: string
  password: string
}

const DEMO_ACCOUNTS = [
  { label: 'Agent 1', email: 'agent1@dev.local' },
  { label: 'Agent 2', email: 'agent2@dev.local' },
  { label: 'Supervisor', email: 'supervisor@dev.local' },
  { label: 'Admin', email: 'admin@dev.local' },
]

type LoginField = 'identifier' | 'password'

// Compact by default so the page fits a 768 px-high laptop screen; roomier on tall screens.
const inputClass =
  'h-12 tall:h-14 w-full rounded-2xl border-[1.5px] bg-[#f6f6f6] px-5 text-[15px] leading-5.5 text-[#1c1c1c] outline-none transition placeholder:text-[#8f8f8f] focus:border-[#007976] focus:bg-white focus:ring-4 focus:ring-teal/25'

export function LoginForm({ onLogin }: { onLogin: (credentials: LoginCredentials) => Promise<void> }) {
  const id = useId()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [touched, setTouched] = useState<Partial<Record<LoginField, boolean>>>({})
  const identifierError = validateStaffEmail(identifier)
  const passwordError = validateStaffPassword(password, true, 1)
  const errors = { identifier: touched.identifier ? identifierError : undefined, password: touched.password ? passwordError : undefined }
  const valid = !identifierError && !passwordError

  const [busy, setBusy] = useState(false)
  const [loginError, setLoginError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !privacyConsent) return
    setLoginError('')
    setTouched({ identifier: true, password: true })
    if (valid) {
      setBusy(true)
      try {
        await onLogin({ identifier: identifier.trim(), password })
      } catch (error) {
        // On the login form a 401/403 means the credentials or the account, not an expired session.
        setLoginError(
          errorMessage(error, {
            UNAUTHORIZED: 'Email atau password salah. Periksa kembali, lalu coba lagi.',
            FORBIDDEN: 'Akun ini tidak aktif atau tidak punya akses. Hubungi Admin.',
            TOO_MANY_REQUESTS: 'Terlalu banyak percobaan masuk. Tunggu sebentar, lalu coba lagi.',
          }),
        )
      } finally {
        setBusy(false)
      }
    }
  }

  const borderFor = (field: LoginField) =>
    errors[field] ? 'border-danger-soft' : 'border-[#e3e3e3]'

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby={`${id}-title`}
      className="flex w-full flex-col gap-4 rounded-[28px] bg-white p-6 shadow-[0_24px_48px_rgba(0,0,0,0.18)] sm:p-8 tall:gap-6 tall:sm:p-12"
    >
      <header className="flex flex-col gap-1.5 tall:gap-2">
        <h2 id={`${id}-title`} className="text-[26px] leading-8 font-bold tall:text-[30px] tall:leading-9.5">
          Masuk ke Workspace
        </h2>
        <p className="text-[15px] leading-5.5 text-[#5a5a5a]">
          Gunakan akun staf CS Anda untuk melanjutkan.
        </p>
      </header>

      {import.meta.env.DEV && (
        <fieldset className="rounded-2xl border border-[#e3e3e3] px-3 pt-1 pb-3 tall:p-4">
          <legend className="px-2 text-sm font-semibold">Pilih akun demo</legend>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map(({ label, email }) => (
              <Button
                key={email}
                type="button"
                size="sm"
                className="tall:h-10"
                variant={identifier === email ? 'lime' : 'outline'}
                aria-pressed={identifier === email}
                disabled={busy}
                onClick={() => {
                  setIdentifier(email)
                  setPassword(import.meta.env.VITE_DEMO_PASSWORD ?? 'DevPassword123!')
                  setTouched({})
                  setLoginError('')
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-col gap-4 tall:gap-5">
        <div className="flex flex-col gap-1.5 tall:gap-2">
          <label htmlFor={`${id}-identifier`} className="text-sm leading-5 font-medium">
            Email staf
          </label>
          <input
            id={`${id}-identifier`}
            name="identifier"
            type="email"
            autoComplete="username"
            placeholder="nama@bni.co.id"
            value={identifier}
            disabled={busy}
            onChange={(e) => { setIdentifier(e.target.value); setTouched((previous) => ({ ...previous, identifier: true })) }}
            onBlur={() => setTouched((previous) => ({ ...previous, identifier: true }))}
            aria-invalid={Boolean(errors.identifier)}
            aria-describedby={errors.identifier ? `${id}-identifier-error` : undefined}
            className={`${inputClass} ${borderFor('identifier')}`}
          />
          {errors.identifier && (
            <p id={`${id}-identifier-error`} className="text-[13px] leading-4.5 text-danger-soft">
              {errors.identifier}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5 tall:gap-2">
          <label htmlFor={`${id}-password`} className="text-sm leading-5 font-medium">
            Password
          </label>
          <div className="relative">
            <input
              id={`${id}-password`}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Masukkan password"
              value={password}
              disabled={busy}
              onChange={(e) => { setPassword(e.target.value); setTouched((previous) => ({ ...previous, password: true })) }}
              onBlur={() => setTouched((previous) => ({ ...previous, password: true }))}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? `${id}-password-error` : undefined}
              className={`${inputClass} pr-32 ${borderFor('password')}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-controls={`${id}-password`}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg px-2 py-1 text-sm leading-5 font-semibold text-[#007976] transition hover:bg-teal/15"
            >
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
          {errors.password && (
            <p id={`${id}-password-error`} className="text-[13px] leading-4.5 text-danger-soft">
              {errors.password}
            </p>
          )}
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm leading-5 text-ink-soft">
        <input type="checkbox" checked={privacyConsent} onChange={(event) => setPrivacyConsent(event.target.checked)} disabled={busy} className="mt-0.5 size-4 shrink-0 accent-teal" />
        <span>Saya menyetujui pemrosesan data untuk autentikasi dan penggunaan workspace staf sesuai ketentuan pelindungan data pribadi.</span>
      </label>

      {loginError && <p role="alert" className="text-danger-soft">{loginError}</p>}

      <Button type="submit" disabled={busy || !privacyConsent || !valid} variant="lime" size="lg" className="w-full tall:h-14 tall:text-[17px]">
        {busy ? 'Memproses...' : 'Masuk'}
      </Button>

      <p className="rounded-[14px] bg-[#f5f5f5] px-4 py-2.5 tall:py-3 text-[13px] leading-4.5 text-[#5a5a5a]">
        Akses khusus staf CS. Setiap upaya masuk tercatat di log audit.
      </p>
    </form>
  )
}
