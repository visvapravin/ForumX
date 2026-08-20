import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, LockKeyhole, Mail, Building2 } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthDivider } from '../../components/auth/AuthDivider'
import { AuthField } from '../../components/auth/AuthField'
import { GoogleButton } from '../../components/auth/GoogleButton'
import { env } from '../../config/env'
import { routePaths } from '../../routes/routePaths'
import { authService, type AuthApiError } from '../../services/authService'
import { useAuthStore } from '../../store/authStore'

type LoginFieldErrors = Partial<Record<'email' | 'password', string>>

type LocationState = {
  from?: {
    pathname?: string
  }
  message?: string
  tenantSlug?: string
  username?: string
}

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Username or email address is required'),
  password: z.string().min(1, 'Password is required'),
})

const mapLoginValidationErrors = (validationErrors: Record<string, string>): LoginFieldErrors => ({
  email: validationErrors.usernameOrEmail,
  password: validationErrors.password,
})

export const LoginPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const locationState = location.state as LocationState | null

  // Derive target tenant slug from router state or query param, falling back to default
  const activeTenantSlug =
    locationState?.tenantSlug ||
    searchParams.get('tenant') ||
    searchParams.get('tenantSlug') ||
    env.defaultTenantSlug

  const initialUsername = locationState?.username || searchParams.get('username') || ''

  const setSession = useAuthStore((state) => state.setSession)
  const [usernameOrEmail, setUsernameOrEmail] = useState(initialUsername)
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const parsed = loginSchema.safeParse({
      email: usernameOrEmail,
      password,
    })

    if (!parsed.success) {
      setFieldErrors({
        email: parsed.error.flatten().fieldErrors.email?.[0],
        password: parsed.error.flatten().fieldErrors.password?.[0],
      })
      return
    }

    setIsSubmitting(true)

    try {
      const isPlatformAdminCreds =
        parsed.data.email.trim().toLowerCase() === 'platform_admin' ||
        parsed.data.email.trim().toLowerCase() === 'platform-admin@forumx.local'

      const response = isPlatformAdminCreds
        ? await authService.platformLogin({
            usernameOrEmail: parsed.data.email,
            password: parsed.data.password,
          })
        : await authService.login({
            tenantSlug: activeTenantSlug,
            usernameOrEmail: parsed.data.email,
            password: parsed.data.password,
            rememberMe,
          })

      const rawRoles = response.roles ?? []
      const isPlatformAdmin =
        rawRoles.some((r) => r.toUpperCase().includes('PLATFORM_ADMIN')) || isPlatformAdminCreds
      const isTenantAdmin =
        rawRoles.some((r) => r.toUpperCase().includes('TENANT_ADMIN')) ||
        rawRoles.some((r) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
      const isModerator = rawRoles.some((r) => r.toUpperCase().includes('MODERATOR'))

      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        rememberMe,
        user: {
          userId: response.userId,
          username: response.username,
          displayName: response.displayName,
          firstName: response.firstName,
          lastName: response.lastName,
          email: response.email,
          tenantId: response.tenantId,
          tenantSlug: response.tenantSlug || (isPlatformAdmin ? undefined : activeTenantSlug),
          scope: (response as any).scope || (isPlatformAdmin ? 'PLATFORM' : 'TENANT'),
          roles: rawRoles,
          permissions: response.permissions,
        },
      })

      let targetRoute = locationState?.from?.pathname || routePaths.dashboard
      if (isPlatformAdmin || isTenantAdmin) {
        targetRoute = routePaths.admin
      } else if (isModerator) {
        targetRoute = routePaths.moderator
      }

      navigate(targetRoute, { replace: true })
    } catch (error) {
      const authError = error as AuthApiError
      setFieldErrors(mapLoginValidationErrors(authError.validationErrors))
      setFormError(authError.message || 'Invalid username or password. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to continue your discussions">
      {locationState?.message && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <Check size={16} className="shrink-0 text-emerald-400" />
          <span>{locationState.message}</span>
        </div>
      )}

      {activeTenantSlug && activeTenantSlug !== env.defaultTenantSlug && (
        <div className="mt-3 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-medium text-blue-300 flex items-center gap-2">
          <Building2 size={14} className="shrink-0 text-blue-400" />
          <span>
            Signing into workspace: <span className="font-mono font-bold text-amber-300">{activeTenantSlug}</span>
          </span>
        </div>
      )}

      {formError && (
        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-300">
          {formError}
        </div>
      )}

      <form className="mt-[24px]" noValidate onSubmit={handleSubmit}>
        <GoogleButton />
        <AuthDivider />

        <div className="space-y-[19px]">
          <AuthField
            autoComplete="username"
            error={fieldErrors.email}
            icon={Mail}
            label="Email address or Username"
            name="email"
            placeholder="you@example.com or admin_panel"
            type="text"
            value={usernameOrEmail}
            onChange={(e) => setUsernameOrEmail(e.target.value)}
          />
          <AuthField
            autoComplete="current-password"
            error={fieldErrors.password}
            icon={LockKeyhole}
            label="Password"
            name="password"
            placeholder="Enter your password"
            showPasswordToggle
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="mt-[13px] flex items-center justify-between gap-4 text-[16px]">
          <label className="flex cursor-pointer items-center gap-2 text-[#9cc5fb]">
            <input
              checked={rememberMe}
              className="peer sr-only"
              name="rememberMe"
              type="checkbox"
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span className="flex size-5 items-center justify-center rounded-[5px] border border-[#24426d] bg-[#0a1325] text-transparent transition peer-checked:border-[#2563eb] peer-checked:bg-[#2563eb] peer-checked:text-white">
              <Check className="size-3.5 text-white" />
            </span>
            <span className="text-[12px] font-semibold text-[#8fa0b8] transition hover:text-[#c4d1e2]">
              Remember me
            </span>
          </label>

          <Link
            className="text-[12px] font-semibold text-[#2f81f7] transition hover:text-[#58a6ff] hover:underline"
            to={routePaths.forgotPassword}
          >
            Forgot password?
          </Link>
        </div>

        <button
          className="mt-[28px] flex h-11 w-full items-center justify-center rounded-xl bg-[#2563eb] text-sm font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,0.4)] transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-[28px] text-center text-[12px] text-[#8fa0b8]">
        Don&apos;t have an account?{' '}
        <Link
          className="font-semibold text-[#2f81f7] transition hover:text-[#58a6ff] hover:underline"
          to={routePaths.register}
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}
