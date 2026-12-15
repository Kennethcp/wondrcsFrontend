import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { saveWorkspaceSession } from './lib/workspaceSession'
import { workspacePaths } from './lib/workspaceRoutes'
import { AgentConsolePage } from './pages/AgentConsolePage'
import { setUnauthorizedHandler } from './api/http'
import { SupervisorDashboardPage } from './pages/SupervisorDashboardPage'
import { AdminPage } from './pages/AdminPage'
import { LoginPage } from './pages/LoginPage'
import { request, type Session } from './lib/staffApi'

function App({ initialSession }: { initialSession: Session | null }) {
  const [session, setSession] = useState<Session | null>(initialSession)
  const { pathname } = useLocation()
  function signOut() {
    saveWorkspaceSession(null)
    setSession(null)
  }

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    if (!session) return
    const remaining = Date.parse(session.expiresAt) - Date.now()
    if (!Number.isFinite(remaining)) return
    const timeout = window.setTimeout(signOut, Math.max(0, remaining))
    return () => window.clearTimeout(timeout)
  }, [session])

  if (!session) {
    // Keep direct URLs intact through sign-in, then check the destination against the role.
    return <LoginPage onLogin={async ({ identifier, password }) => {
      const result = await request<Session>('/api/auth/staff/login', undefined, 'POST', { email: identifier, password })
      if (result.staff.role === 'AGENT' && !result.staff.agent) throw new Error('Profil agen belum tersedia.')
      saveWorkspaceSession(result)
      setSession(result)
    }} />
  }
  const { staff } = session
  const paths = workspacePaths(staff.role)
  if (!paths.includes(pathname)) return <Navigate to={paths[0]} replace />

  const workspace = staff.role === 'ADMIN'
    ? <AdminPage staffId={staff.id} name={staff.fullName} onSignOut={signOut} />
    : staff.role === 'SUPERVISOR'
      ? <SupervisorDashboardPage token={session.token} name={staff.fullName} onSignOut={signOut} />
      : <AgentConsolePage session={session} onLogout={signOut} />

  // A shared route per role keeps the mounted console and active call across tab changes.
  return (
    <Routes>
      <Route path="/agent/*" element={staff.role === 'AGENT' ? workspace : null} />
      <Route path="/supervisor/*" element={staff.role === 'SUPERVISOR' ? workspace : null} />
      <Route path="/admin/staf" element={staff.role === 'ADMIN' ? workspace : null} />
    </Routes>
  )
}
export default App
