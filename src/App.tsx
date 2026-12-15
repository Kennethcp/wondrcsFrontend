import { useEffect, useState } from 'react'
import { setUnauthorizedHandler } from './api/http'
import { clearSession, restoreSession, saveSession, type StaffSession } from './api/session'
import { AgentConsolePage } from './pages/AgentConsolePage'
import { LoginPage } from './pages/LoginPage'
import { SupervisorDashboardPage } from './pages/SupervisorDashboardPage'

function App() {
  const [session, setSession] = useState<StaffSession | null>(restoreSession)

  const signOut = () => {
    clearSession()
    setSession(null)
  }

  // A 401 on any request means the token expired or was revoked.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setSession(null)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // Sign out when the Staff JWT runs out, even if no request is made.
  const expiresAt = session?.expiresAt
  useEffect(() => {
    if (!expiresAt) return
    const timer = setTimeout(
      () => {
        clearSession()
        setSession(null)
      },
      Math.max(0, Date.parse(expiresAt) - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [expiresAt])

  if (!session) {
    return (
      <LoginPage
        onSignedIn={(next, remember) => {
          saveSession(next, remember)
          setSession(next)
        }}
      />
    )
  }

  return session.staff.role === 'SUPERVISOR' ? (
    <SupervisorDashboardPage staff={session.staff} onSignOut={signOut} />
  ) : (
    <AgentConsolePage staff={session.staff} onSignOut={signOut} />
  )
}

export default App
