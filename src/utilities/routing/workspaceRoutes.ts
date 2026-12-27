import { useLocation, useNavigate } from 'react-router'

export const agentRoutes = {
  'Halaman Utama': '/agent',
  Riwayat: '/agent/riwayat',
  Ticket: '/agent/tiket',
  Performa: '/agent/performa',
} as const

/** The Ticket page with this ticket open. */
export const agentTicketPath = (id: string) => `${agentRoutes.Ticket}?ticket=${encodeURIComponent(id)}`

export const supervisorRoutes = {
  Wallboard: '/supervisor',
  Riwayat: '/supervisor/riwayat',
  Performa: '/supervisor/performa',
  'Fraud Watchlist': '/supervisor/fraud-watchlist',
  'Tiket & SLA': '/supervisor/tiket-sla',
  'QA & Rekaman': '/supervisor/qa-rekaman',
} as const

/** The Riwayat page with this call's detail open. */
export const supervisorCallPath = (uuid: string) => `${supervisorRoutes.Riwayat}/${encodeURIComponent(uuid)}`

export const legacyRecoveryRoute = '/supervisor/recovery'

export const adminRoute = '/admin/staf'

type Role = 'AGENT' | 'SUPERVISOR' | 'ADMIN'

export function workspacePaths(role: Role): readonly string[] {
  if (role === 'AGENT') return Object.values(agentRoutes)
  if (role === 'SUPERVISOR') return [...Object.values(supervisorRoutes), legacyRecoveryRoute]
  return [adminRoute]
}

/** Where the login page sends a visitor back to after signing in. */
export type LoginRedirectState = { from?: string }

/** First page of a role's workspace. */
export function homePath(role: Role) {
  return workspacePaths(role)[0]
}

/** The page to open after login: the one asked for, if this role may open it. */
export function isWorkspacePath(role: Role, pathname: string) {
  if (workspacePaths(role).includes(pathname)) return true
  if (role === 'ADMIN') return false
  const history = role === 'AGENT' ? agentRoutes.Riwayat : supervisorRoutes.Riwayat
  return pathname.startsWith(`${history}/`) && /^[^/]+$/.test(pathname.slice(history.length + 1))
}

export function afterLoginPath(role: Role, from: string | undefined) {
  return from && isWorkspacePath(role, from.split('?')[0]) ? from : homePath(role)
}

export function useWorkspacePage<Page extends string>(routes: Record<Page, string>, fallback: Page) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const page = (Object.keys(routes) as Page[]).find((item) => routes[item] === pathname || (item === 'Riwayat' && pathname.startsWith(`${routes[item]}/`))) ?? fallback
  const setPage = (next: Page) => {
    if (routes[next] !== pathname) void navigate(routes[next])
  }
  return [page, setPage] as const
}
