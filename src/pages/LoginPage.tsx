import { useState } from 'react'
import { loginStaff } from '../api/endpoints'
import { ApiError, errorMessage } from '../api/http'
import type { StaffSession } from '../api/session'
import { LegalNotice, LoginBrand, LoginForm, type LoginCredentials } from '../components/organisms/auth'
import { AuthTemplate } from '../components/templates'

// Built from Dashboard - Copy.figcraft › "Login Page - Final".

/** Staff login (POST /api/auth/staff/login). The workspace follows the role in the response. */
export function LoginPage({ onSignedIn }: { onSignedIn: (session: StaffSession, remember: boolean) => void }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function login({ email, password, remember }: LoginCredentials) {
    setPending(true)
    setError(null)
    try {
      const session = await loginStaff(email, password)
      if (session.staff.role === 'ADMIN') {
        setError('Akun admin belum punya workspace di aplikasi ini. Gunakan akun agent atau supervisor.')
        return
      }
      onSignedIn(session, remember)
    } catch (e) {
      setError(e instanceof ApiError && (e.status === 401 || e.status === 400) ? 'Email atau password salah.' : errorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthTemplate
      brand={<LoginBrand />}
      form={<LoginForm onLogin={login} pending={pending} error={error} />}
      legal={<LegalNotice />}
    />
  )
}
