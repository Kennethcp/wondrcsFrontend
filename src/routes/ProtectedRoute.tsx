import { Navigate, Outlet, useLocation } from 'react-router'
import type { Staff } from '../lib/staffApi'
import { homePath, workspacePaths, type LoginRedirectState } from '../lib/workspaceRoutes'
import { NotFoundPage } from '../pages/NotFoundPage'
import { useAuthStore } from '../stores/authStore'

/** Pages behind this route need a signed-in session; anyone else goes to /login. */
export function RequireAuth() {
  const signedIn = useAuthStore((state) => state.staff !== null)
  const { pathname } = useLocation()
  if (!signedIn) return <Navigate to="/login" replace state={{ from: pathname } satisfies LoginRedirectState} />
  return <Outlet />
}

/**
 * Pages behind this route belong to one role. Staff of another role go back to their own
 * workspace; an unknown page inside the workspace shows the 404 page.
 */
export function RequireRole({ role }: { role: Staff['role'] }) {
  const own = useAuthStore((state) => state.staff?.role)
  const { pathname } = useLocation()
  if (!own) return null
  if (own !== role) return <Navigate to={homePath(own)} replace />
  if (!workspacePaths(role).includes(pathname)) return <NotFoundPage homePath={homePath(own)} />
  return <Outlet />
}
