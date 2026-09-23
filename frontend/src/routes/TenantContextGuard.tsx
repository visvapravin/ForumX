import { Navigate, Outlet, useParams } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { tokenStorage } from '../utils/tokenStorage'
import { routePaths } from './routePaths'
import { NotFoundPage } from '../pages/common/NotFoundPage'

const RESERVED_SLUGS = new Set([
  'platform',
  'admin',
  'api',
  'auth',
  'ws',
  'actuator',
  'swagger',
  'swagger-ui',
  'v3',
  'verify-email',
  'reset-password',
  'forgot-password',
  'accept-invitation',
  'accept-admin-invitation',
  'accept-tenant-admin-invitation',
])

/**
 * Route guard for tenant-scoped workspaces (/:tenantSlug/...).
 * Ensures that:
 * 1. The tenantSlug is not a reserved system path.
 * 2. The user is authenticated.
 * 3. The user's authenticated tenant context aligns with the URL tenant slug.
 */
export const TenantContextGuard = () => {
  const { tenantSlug } = useParams<{ tenantSlug: string }>()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()

  if (!tenantSlug) {
    return <NotFoundPage />
  }

  const normalizedUrlSlug = tenantSlug.trim().toLowerCase()

  // Guard against capturing reserved routes
  if (RESERVED_SLUGS.has(normalizedUrlSlug)) {
    return <NotFoundPage />
  }

  // If unauthenticated, redirect to tenant login
  if (!isAuthenticated) {
    return <Navigate to={routePaths.tenant.login(normalizedUrlSlug)} replace />
  }

  // If platform admin attempts to access normal tenant workspace without tenant role
  if (user?.scope === 'PLATFORM') {
    return <Navigate to={routePaths.platform.dashboard} replace />
  }

  const sessionTenantSlug = user?.tenantSlug?.trim().toLowerCase()

  // Guard: if user JWT tenant does not match the URL tenant, redirect with clear message
  if (sessionTenantSlug && sessionTenantSlug !== normalizedUrlSlug) {
    return (
      <Navigate
        to={routePaths.tenant.login(normalizedUrlSlug)}
        replace
        state={{ message: `Please sign in to access the '${tenantSlug}' workspace.` }}
      />
    )
  }

  return <Outlet />
}
