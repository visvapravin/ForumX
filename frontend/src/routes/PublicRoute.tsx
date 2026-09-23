import { Navigate, Outlet, useParams } from 'react-router-dom'
import { routePaths } from './routePaths'
import { useAuthStore } from '../store/authStore'
import { tokenStorage } from '../utils/tokenStorage'

export const PublicRoute = () => {
  const { tenantSlug: urlTenantSlug } = useParams<{ tenantSlug?: string }>()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()

  if (isAuthenticated) {
    if (user?.scope === 'PLATFORM') {
      return <Navigate to={routePaths.platform.dashboard} replace />
    }

    const sessionSlug = user?.tenantSlug?.toLowerCase()
    const targetUrlSlug = urlTenantSlug?.toLowerCase()

    // If already authenticated in this exact tenant, redirect to dashboard
    if (sessionSlug && (!targetUrlSlug || sessionSlug === targetUrlSlug)) {
      return <Navigate to={routePaths.tenant.dashboard(sessionSlug)} replace />
    }
  }

  return <Outlet />
}
