import { useParams } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { tokenStorage } from '../utils/tokenStorage'

/**
 * Hook to retrieve the current active tenant slug.
 * Prioritizes route parameters (e.g. `/:tenantSlug/...`) and falls back to authenticated session user.
 */
export const useTenantSlug = (): string => {
  const { tenantSlug } = useParams<{ tenantSlug: string }>()
  if (tenantSlug && tenantSlug.trim().length > 0) {
    return tenantSlug.trim().toLowerCase()
  }

  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()
  return user?.tenantSlug?.trim().toLowerCase() || ''
}
