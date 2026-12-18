import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { saveWorkspaceSession } from './lib/workspaceSession'
import { workspacePaths } from './lib/workspaceRoutes'
import { setUnauthorizedHandler, UserFacingError } from './api/http'
import { LoginPage } from './pages/LoginPage'
import { request, type Session } from './lib/staffApi'

// Each role's workspace is its own chunk: an agent never downloads the Supervisor or Admin code.
const AgentConsolePage = lazy(() => import('./pages/AgentConsolePage').then((m) => ({ default: m.AgentConsolePage })))
const SupervisorDashboardPage = lazy(() =>
  import('./pages/SupervisorDashboardPage').then((m) => ({ default: m.SupervisorDashboardPage })),
)
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))

function WorkspaceLoading() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-sm leading-5 font-medium text-ink-soft">
      Memuat workspace…
    </div>
  )
}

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
      if (result.staff.role === 'AGENT' && !result.staff.agent) throw new UserFacingError('Akun ini belum punya profil agent. Hubungi Admin untuk melengkapinya.')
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
    <Suspense fallback={<WorkspaceLoading />}>
      <Routes>
        <Route path="/agent/*" element={staff.role === 'AGENT' ? workspace : null} />
        <Route path="/supervisor/*" element={staff.role === 'SUPERVISOR' ? workspace : null} />
        <Route path="/admin/staf" element={staff.role === 'ADMIN' ? workspace : null} />
      </Routes>
    </Suspense>
  )
}
export default App
