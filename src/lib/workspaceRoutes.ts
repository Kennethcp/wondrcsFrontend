import { useLocation, useNavigate } from 'react-router'

export const agentRoutes = {
  'Halaman Utama': '/agent',
  Riwayat: '/agent/riwayat',
  Ticket: '/agent/tiket',
  Performa: '/agent/performa',
} as const

export const supervisorRoutes = {
  Wallboard: '/supervisor',
  Performa: '/supervisor/performa',
  'Fraud Watchlist': '/supervisor/fraud-watchlist',
  Recovery: '/supervisor/recovery',
  'Tiket & SLA': '/supervisor/tiket-sla',
  'QA & Rekaman': '/supervisor/qa-rekaman',
} as const

export const adminRoute = '/admin/staf'

export function workspacePaths(role: 'AGENT' | 'SUPERVISOR' | 'ADMIN'): readonly string[] {
  if (role === 'AGENT') return Object.values(agentRoutes)
  if (role === 'SUPERVISOR') return Object.values(supervisorRoutes)
  return [adminRoute]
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
