import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { routePaths } from '../../routes/routePaths'
import { authService } from '../../services/authService'
import { useAuthStore } from '../../store/authStore'
import { useTenantSlug } from '../../hooks/useTenantSlug'

type GoogleButtonProps = {
  compact?: boolean
  tenantSlug?: string
}

export const GoogleButton = ({ compact = false, tenantSlug }: GoogleButtonProps) => {
  const navigate = useNavigate()
  const fallbackTenantSlug = useTenantSlug()
  const activeTenantSlug = tenantSlug || fallbackTenantSlug || 'default'

  const setSession = useAuthStore((state) => state.setSession)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSuccess = async (credentialResponse: { credential?: string }) => {
    if (!credentialResponse.credential) {
      setError('Google sign-in failed. No credential received.')
      return
    }
    setError('')
    setIsLoading(true)
    try {
      const response = await authService.googleLogin({
        idToken: credentialResponse.credential,
        tenantSlug: activeTenantSlug,
      })

      const rawRoles = response.roles ?? []
      const isPlatformAdmin = rawRoles.some((r) => r.toUpperCase().includes('PLATFORM_ADMIN'))
      const isTenantAdmin =
        rawRoles.some((r) => r.toUpperCase().includes('TENANT_ADMIN')) ||
        rawRoles.some((r) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
      const isModerator = rawRoles.some((r) => r.toUpperCase().includes('MODERATOR'))

      const resolvedSlug = response.tenantSlug || activeTenantSlug

      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        rememberMe: true,
        user: {
          userId: response.userId,
          username: response.username,
          displayName: response.displayName,
          firstName: (response as any).firstName,
          lastName: (response as any).lastName,
          email: response.email,
          tenantId: response.tenantId,
          tenantSlug: resolvedSlug,
          scope: (response as any).scope || 'TENANT',
          roles: response.roles,
          permissions: response.permissions,
        },
      })

      let targetRoute = resolvedSlug ? routePaths.tenant.dashboard(resolvedSlug) : routePaths.dashboard
      if (isPlatformAdmin) {
        targetRoute = routePaths.platform.dashboard
      } else if (isTenantAdmin && resolvedSlug) {
        targetRoute = routePaths.tenant.admin(resolvedSlug)
      } else if (isModerator && resolvedSlug) {
        targetRoute = routePaths.tenant.moderator(resolvedSlug)
      }

      navigate(targetRoute, { replace: true })
    } catch (err: any) {
      setError(err?.message ?? 'Google sign-in failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Our custom styled button wrapping the invisible GoogleLogin */}
      <div className="relative">
        {/* Visible styled button */}
        <div
          className={[
            'pointer-events-none flex w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-[#f8f9ff] font-medium text-[#3c4043]',
            compact ? 'h-[40px] text-[13px]' : 'h-[48px] text-[15px]',
          ].join(' ')}
          aria-hidden="true"
        >
          {isLoading ? (
            <svg className="animate-spin" fill="none" height={20} viewBox="0 0 24 24" width={20}>
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#4285F4" strokeWidth="4" />
              <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#4285F4" />
            </svg>
          ) : (
            <svg height={20} viewBox="0 0 24 24" width={20} xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
            </svg>
          )}
          {isLoading ? 'Signing in...' : 'Continue with Google'}
        </div>

        {/* Invisible GoogleLogin overlay — captures the click and opens Google popup */}
        <div
          className="absolute inset-0 cursor-pointer overflow-hidden rounded-full opacity-0"
          style={{ fontSize: 0 }}
        >
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={() => setError('Google sign-in was cancelled or failed.')}
            useOneTap={false}
            width="800"
            size="large"
            shape="pill"
          />
        </div>
      </div>

      {error ? <p className="text-center text-[11px] text-[#ff8f8f]">{error}</p> : null}
    </div>
  )
}
