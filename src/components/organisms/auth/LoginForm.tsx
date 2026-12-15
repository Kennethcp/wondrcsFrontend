import { useId, useState, type FormEvent } from 'react'
import { Button } from '../../atoms'

// Login card of "Login Page - Final".

export type LoginCredentials = {
  email: string
  password: string
  remember: boolean
}

type FieldErrors = Partial<Record<'email' | 'password', string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputClass =
  'h-14 w-full rounded-2xl border-[1.5px] bg-[#f6f6f6] px-5 text-[15px] leading-5.5 text-[#1c1c1c] outline-none transition placeholder:text-[#8f8f8f] focus:border-[#007976] focus:bg-white focus:ring-4 focus:ring-teal/25'

/** `pending` while the login request runs; `error` is the server's answer (wrong password, rate limit…). */
export function LoginForm({
  onLogin,
  pending = false,
  error = null,
}: {
  onLogin: (credentials: LoginCredentials) => void
  pending?: boolean
  error?: string | null
}) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: FieldErrors = {}
    if (!email.trim()) next.email = 'Email wajib diisi.'
    else if (!EMAIL.test(email.trim())) next.email = 'Format email tidak valid.'
    if (!password) next.password = 'Password wajib diisi.'
    setErrors(next)
    if (Object.keys(next).length === 0) {
      onLogin({ email: email.trim(), password, remember })
    }
  }

  const borderFor = (field: keyof FieldErrors) =>
    errors[field] ? 'border-danger-soft' : 'border-[#e3e3e3]'

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-labelledby={`${id}-title`}
      className="flex w-full flex-col gap-6 rounded-[28px] bg-white p-8 shadow-[0_24px_48px_rgba(0,0,0,0.18)] sm:p-12"
    >
      <header className="flex flex-col gap-2">
        <h2 id={`${id}-title`} className="text-[30px] leading-9.5 font-bold">
          Masuk ke Workspace
        </h2>
        <p className="text-[15px] leading-5.5 text-[#5a5a5a]">
          Gunakan akun staf CS Anda untuk melanjutkan.
        </p>
      </header>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-email`} className="text-sm leading-5 font-medium">
            Email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="nama@bni.co.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${id}-email-error` : undefined}
            className={`${inputClass} ${borderFor('email')}`}
          />
          {errors.email && (
            <p id={`${id}-email-error`} className="text-[13px] leading-4.5 text-danger-soft">
              {errors.email}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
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
              onChange={(e) => setPassword(e.target.value)}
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

      <div className="flex items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm leading-5 text-[#5a5a5a]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-4.5 cursor-pointer rounded-[5px] accent-[#007976]"
          />
          Ingat saya
        </label>
        <a
          href="#lupa-password"
          className="rounded text-sm leading-5 font-semibold text-[#007976] hover:underline"
        >
          Lupa password?
        </a>
      </div>

      {error && (
        <p role="alert" className="rounded-[14px] bg-[#fde8e8] px-4 py-3 text-sm leading-5 font-medium text-[#b4262b]">
          {error}
        </p>
      )}

      <Button type="submit" variant="lime" size="xl" className="w-full" disabled={pending}>
        {pending ? 'Memeriksa…' : 'Masuk'}
      </Button>

      <p className="rounded-[14px] bg-[#f5f5f5] px-4 py-3 text-[13px] leading-4.5 text-[#5a5a5a]">
        Akses khusus staf CS. Setiap upaya masuk tercatat di log audit.
      </p>
    </form>
  )
}
