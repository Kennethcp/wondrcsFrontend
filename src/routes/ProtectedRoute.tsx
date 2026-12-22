import { Navigate, Outlet, useLocation } from 'react-router'
import type { Session } from '../utilities/api/staffApi'
import { homePath, isWorkspacePath, type LoginRedirectState } from '../utilities/routing/workspaceRoutes'
import { NotFoundPage } from '../pages/NotFoundPage'

/** Pages behind this route need a signed-in session; anyone else goes to /login. */
export function RequireAuth({ session }: { session: Session | null }) {
  const { pathname, search } = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: pathname + search } satisfies LoginRedirectState} />
  return <Outlet />
}

/**
 * Pages behind this route belong to one role. Staff of another role go back to their own
 * workspace; an unknown page inside the workspace shows the 404 page.
 */
export function RequireRole({ session, role }: { session: Session; role: Session['staff']['role'] }) {
  const { pathname } = useLocation()
  const own = session.staff.role
  if (own !== role) return <Navigate to={homePath(own)} replace />
  if (!isWorkspacePath(role, pathname)) return <NotFoundPage homePath={homePath(own)} />
  return <Outlet />
}
