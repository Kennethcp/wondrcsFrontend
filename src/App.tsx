import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { afterLoginPath, homePath, type LoginRedirectState } from './lib/workspaceRoutes'
import { RequireAuth, RequireRole } from './routes/ProtectedRoute'
import { useAuthStore } from './stores/authStore'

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

function App() {
  // `staff` only changes on sign-in, sign-out or a change of account (in any tab), never on a
  // token refresh, so the workspace and an active call are not re-rendered by one.
  const staff = useAuthStore((state) => state.staff)
  const login = useAuthStore((state) => state.login)
  const location = useLocation()
  const from = (location.state as LoginRedirectState | null)?.from

  // One route per role keeps the mounted console and active call across tab changes:
  // /agent, /agent/riwayat, … all render the same AgentConsolePage, which reads the URL itself.
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <Routes>
        <Route path="/login" element={staff ? <Navigate to={afterLoginPath(staff.role, from)} replace /> : <LoginPage onLogin={login} />} />
        <Route element={<RequireAuth />}>
          {/* Without a session every path still has to match a route here, so RequireAuth can redirect it to /login. */}
          {staff ? (
            <>
              <Route path="/" element={<Navigate to={homePath(staff.role)} replace />} />
              <Route element={<RequireRole role="AGENT" />}>
                <Route path="/agent/*" element={<AgentConsolePage />} />
              </Route>
              <Route element={<RequireRole role="SUPERVISOR" />}>
                <Route path="/supervisor/*" element={<SupervisorDashboardPage />} />
              </Route>
              <Route element={<RequireRole role="ADMIN" />}>
                <Route path="/admin/*" element={<AdminPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage homePath={homePath(staff.role)} />} />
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
