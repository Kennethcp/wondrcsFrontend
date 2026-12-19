import { useLocation, useNavigate } from 'react-router'

export const agentRoutes = {
  'Halaman Utama': '/agent',
  Riwayat: '/agent/riwayat',
  Ticket: '/agent/tiket',
  Performa: '/agent/performa',
} as const

export const supervisorRoutes = {
  Wallboard: '/supervisor',
  Riwayat: '/supervisor/riwayat',
  Performa: '/supervisor/performa',
  'Fraud Watchlist': '/supervisor/fraud-watchlist',
  Recovery: '/supervisor/recovery',
  'Tiket & SLA': '/supervisor/tiket-sla',
  'QA & Rekaman': '/supervisor/qa-rekaman',
} as const

export const adminRoute = '/admin/staf'

type Role = 'AGENT' | 'SUPERVISOR' | 'ADMIN'

export function workspacePaths(role: Role): readonly string[] {
  if (role === 'AGENT') return Object.values(agentRoutes)
  if (role === 'SUPERVISOR') return Object.values(supervisorRoutes)
  return [adminRoute]
}

/** Where the login page sends a visitor back to after signing in. */
export type LoginRedirectState = { from?: string }

/** First page of a role's workspace. */
export function homePath(role: Role) {
  return workspacePaths(role)[0]
}

/** The page to open after login: the one asked for, if this role may open it. */
export function afterLoginPath(role: Role, from: string | undefined) {
  return from && workspacePaths(role).includes(from) ? from : homePath(role)
}

export function useWorkspacePage<Page extends string>(routes: Record<Page, string>, fallback: Page) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const page = (Object.keys(routes) as Page[]).find((item) => routes[item] === pathname) ?? fallback
  const setPage = (next: Page) => {
    if (routes[next] !== pathname) void navigate(routes[next])
  }
  return [page, setPage] as const
}
