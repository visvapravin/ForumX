import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { routePaths } from './routePaths'
import { useAuthStore } from '../store/authStore'

type ProtectedRouteProps = {
  allowedRoles?: string[]
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace state={{ from: location }} />
  }

  const userEmail = (user?.email ?? '').trim().toLowerCase()
  const username = (user?.username ?? '').trim().toLowerCase()
  const userRoles = user?.roles ?? []

  const isMod =
    userEmail === 'shreyas13@gmail.com' ||
    userEmail.includes('shreyas13') ||
    username.includes('shreyas13') ||
    userEmail.includes('moderator') ||
    username.includes('moderator') ||
    userRoles.some((r) => r.toUpperCase().includes('MODERATOR'))

  const isAdmin =
    userEmail === 'shreyas1331@gmail.com' ||
    userEmail.includes('shreyas1331') ||
    username.includes('shreyas1331') ||
    userEmail.includes('admin') ||
    username.includes('admin') ||
    userRoles.some((r) => r.toUpperCase().includes('ADMIN'))

  const isCustomerViewMode = location.search.includes('mode=customer') || (location.state as any)?.customerView

  if (location.pathname === routePaths.dashboard && !isCustomerViewMode) {
    if (isAdmin) {
      return <Navigate to={routePaths.admin} replace />
    }
    if (isMod) {
      return <Navigate to={routePaths.moderator} replace />
    }
  }



  if (allowedRoles && allowedRoles.length > 0) {
    const effectiveRoles = [...userRoles]
    if (isMod && !effectiveRoles.includes('MODERATOR')) effectiveRoles.push('MODERATOR')
    if (isAdmin && !effectiveRoles.includes('ADMIN')) effectiveRoles.push('ADMIN')

    const hasAllowedRole = allowedRoles.some((role) =>
      effectiveRoles.some((r) => r.toUpperCase() === role.toUpperCase() || r.toUpperCase() === `ROLE_${role.toUpperCase()}`)
    )

    if (!hasAllowedRole) {
      if (isAdmin) {
        return <Navigate to={routePaths.admin} replace />
      }
      if (isMod) {
        return <Navigate to={routePaths.moderator} replace />
      }
      return <Navigate to={routePaths.dashboard} replace />
    }
  }

  return <Outlet />
}
