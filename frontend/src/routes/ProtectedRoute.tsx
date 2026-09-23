import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { routePaths } from './routePaths'
import { useAuthStore } from '../store/authStore'
import { tokenStorage } from '../utils/tokenStorage'

type ProtectedRouteProps = {
  allowedRoles?: string[]
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const location = useLocation()
  const { tenantSlug: urlTenantSlug } = useParams<{ tenantSlug?: string }>()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()

  const resolvedTenantSlug =
    urlTenantSlug?.trim().toLowerCase() ||
    user?.tenantSlug?.trim().toLowerCase() ||
    ''

  if (!isAuthenticated) {
    const loginTarget = resolvedTenantSlug
      ? routePaths.tenant.login(resolvedTenantSlug)
      : routePaths.platform.login
    return <Navigate to={loginTarget} replace state={{ from: location }} />
  }

  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const isTenantAdmin =
    userRoles.some((r: string) => r.toUpperCase().includes('TENANT_ADMIN')) ||
    userRoles.some((r: string) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
  const isModerator = userRoles.some((r: string) => r.toUpperCase().includes('MODERATOR'))

  if (allowedRoles && allowedRoles.length > 0) {
    const hasAllowedRole = allowedRoles.some((role) =>
      userRoles.some((r: string) => {
        const normR = r.toUpperCase().replace('ROLE_', '')
        const normRole = role.toUpperCase().replace('ROLE_', '')
        if (normR === normRole) return true
        if (normRole === 'ADMIN' && (normR === 'PLATFORM_ADMIN' || normR === 'TENANT_ADMIN')) return true
        return false
      })
    )

    if (!hasAllowedRole) {
      if (isPlatformAdmin) {
        return <Navigate to={routePaths.platform.dashboard} replace />
      }
      if (resolvedTenantSlug) {
        if (isTenantAdmin) {
          return <Navigate to={routePaths.tenant.admin(resolvedTenantSlug)} replace />
        }
        if (isModerator) {
          return <Navigate to={routePaths.tenant.moderator(resolvedTenantSlug)} replace />
        }
        return <Navigate to={routePaths.tenant.dashboard(resolvedTenantSlug)} replace />
      }
      return <Navigate to={routePaths.platform.login} replace />
    }
  }

  return <Outlet />
}
