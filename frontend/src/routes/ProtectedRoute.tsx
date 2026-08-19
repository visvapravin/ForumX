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

  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const isTenantAdmin =
    userRoles.some((r) => r.toUpperCase().includes('TENANT_ADMIN')) ||
    userRoles.some((r) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
  const isModerator = userRoles.some((r) => r.toUpperCase().includes('MODERATOR'))

  const isCustomerViewMode = location.search.includes('mode=customer') || (location.state as any)?.customerView

  if (location.pathname === routePaths.dashboard && !isCustomerViewMode) {
    if (isPlatformAdmin || isTenantAdmin) {
      return <Navigate to={routePaths.admin} replace />
    }
    if (isModerator) {
      return <Navigate to={routePaths.moderator} replace />
    }
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasAllowedRole = allowedRoles.some((role) =>
      userRoles.some((r) => {
        const normR = r.toUpperCase().replace('ROLE_', '')
        const normRole = role.toUpperCase().replace('ROLE_', '')
        if (normR === normRole) return true
        if (normRole === 'ADMIN' && (normR === 'PLATFORM_ADMIN' || normR === 'TENANT_ADMIN')) return true
        return false
      })
    )

    if (!hasAllowedRole) {
      if (isPlatformAdmin || isTenantAdmin) {
        return <Navigate to={routePaths.admin} replace />
      }
      if (isModerator) {
        return <Navigate to={routePaths.moderator} replace />
      }
      return <Navigate to={routePaths.dashboard} replace />
    }
  }

  return <Outlet />
}
