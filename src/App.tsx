import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { onWorkspaceSessionChange, saveWorkspaceSession, signOutWorkspace } from './lib/workspaceSession'
import { setUnauthorizedHandler, UserFacingError } from './api/http'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { afterLoginPath, homePath, type LoginRedirectState } from './lib/workspaceRoutes'
import { RequireAuth, RequireRole } from './routes/ProtectedRoute'
import type { LoginCredentials } from './components/organisms/auth'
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
  const location = useLocation()
  const from = (location.state as LoginRedirectState | null)?.from
  function signOut() {
    signOutWorkspace()
    setSession(null)
  }

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [])

  // The access token is renewed in lib/workspaceSession.ts and read where it is used
  // (currentAuthToken), so a refresh does not re-render the workspace or drop an active call.
  // Only a sign-out, an ended session or another staff member signing in (in any tab) changes it.
  useEffect(
    () => onWorkspaceSessionChange((next) => setSession((prev) => (!next ? null : prev?.staff.id === next.staff.id ? prev : next))),
    [],
  )

  const login = async ({ identifier, password }: LoginCredentials) => {
    const result = await request<Session>('/api/auth/staff/login', undefined, 'POST', { email: identifier, password })
    if (result.staff.role === 'AGENT' && !result.staff.agent) throw new UserFacingError('Akun ini belum punya profil agent. Hubungi Admin untuk melengkapinya.')
    saveWorkspaceSession(result)
    setSession(result)
  }

  // One route per role keeps the mounted console and active call across tab changes:
  // /agent, /agent/riwayat, … all render the same AgentConsolePage, which reads the URL itself.
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <Routes>
        <Route path="/login" element={session ? <Navigate to={afterLoginPath(session.staff.role, from)} replace /> : <LoginPage onLogin={login} />} />
        <Route element={<RequireAuth session={session} />}>
          {/* Without a session every path still has to match a route here, so RequireAuth can redirect it to /login. */}
          {session ? (
            <>
              <Route path="/" element={<Navigate to={homePath(session.staff.role)} replace />} />
              <Route element={<RequireRole session={session} role="AGENT" />}>
                <Route path="/agent/*" element={<AgentConsolePage session={session} onLogout={signOut} />} />
              </Route>
              <Route element={<RequireRole session={session} role="SUPERVISOR" />}>
                <Route path="/supervisor/*" element={<SupervisorDashboardPage token={session.token} name={session.staff.fullName} onSignOut={signOut} />} />
              </Route>
              <Route element={<RequireRole session={session} role="ADMIN" />}>
                <Route path="/admin/*" element={<AdminPage staffId={session.staff.id} name={session.staff.fullName} onSignOut={signOut} />} />
              </Route>
              <Route path="*" element={<NotFoundPage homePath={homePath(session.staff.role)} />} />
            </>
          ) : (
            <Route path="*" element={null} />
          )}
        </Route>
      </Routes>
    </Suspense>
  )
}
export default App
