import { lazy, Suspense, useEffect } from 'react'
import { LoadingSkeleton } from './components/molecules/LoadingSkeleton'
import { useAuthStore } from './stores/authStore'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { saveWorkspaceSession, signOutWorkspace } from './utilities/auth/workspaceSession'
import { setUnauthorizedHandler, UserFacingError } from './api/http'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { afterLoginPath, homePath, legacyRecoveryRoute, supervisorRoutes, type LoginRedirectState } from './utilities/routing/workspaceRoutes'
import { RequireAuth, RequireRole } from './routes/ProtectedRoute'
import type { LoginCredentials } from './components/organisms/auth'
import { request, type Session } from './utilities/api/staffApi'

// Each role's workspace is its own chunk: an agent never downloads the Supervisor or Admin code.
const AgentConsolePage = lazy(() => import('./pages/AgentConsolePage').then((m) => ({ default: m.AgentConsolePage })))
const SupervisorDashboardPage = lazy(() =>
  import('./pages/SupervisorDashboardPage').then((m) => ({ default: m.SupervisorDashboardPage })),
)
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })))

function WorkspaceLoading() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-5xl place-content-center px-6">
      <LoadingSkeleton message="Memuat workspace…" layout="cards" />
    </div>
  )
}

function LegacyRecoveryRedirect() {
  const { search } = useLocation()
  const kind = new URLSearchParams(search).get('kind')
  const outcome = kind === 'MISSED' || kind === 'FAILED' ? kind : 'ISSUES'
  return <Navigate to={`${supervisorRoutes.Riwayat}?outcome=${outcome}`} replace />
}

function App() {
  const session = useAuthStore((state) => state.workspaceSession)
  const location = useLocation()
  const from = (location.state as LoginRedirectState | null)?.from
  function signOut() {
    signOutWorkspace()
  }

  useEffect(() => {
    setUnauthorizedHandler(signOut)
    return () => setUnauthorizedHandler(null)
  }, [])

  const login = async ({ identifier, password }: LoginCredentials) => {
    const result = await request<Session>('/api/auth/staff/login', undefined, 'POST', { email: identifier, password })
    if (result.staff.role === 'AGENT' && !result.staff.agent) throw new UserFacingError('Akun ini belum punya profil agent. Hubungi Admin untuk melengkapinya.')
    saveWorkspaceSession(result)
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
                <Route path="/agent/:section?/:uuid?" element={<AgentConsolePage key={session.staff.id} session={session} onLogout={signOut} />} />
              </Route>
              <Route element={<RequireRole session={session} role="SUPERVISOR" />}>
                <Route path={legacyRecoveryRoute} element={<LegacyRecoveryRedirect />} />
                <Route path="/supervisor/:section?/:uuid?" element={<SupervisorDashboardPage token={session.token} name={session.staff.fullName} onSignOut={signOut} />} />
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
