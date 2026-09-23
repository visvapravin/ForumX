import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, LockKeyhole, Mail, Building2 } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthDivider } from '../../components/auth/AuthDivider'
import { AuthField } from '../../components/auth/AuthField'
import { GoogleButton } from '../../components/auth/GoogleButton'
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
  const { tenantSlug: urlTenantSlug } = useParams<{ tenantSlug?: string }>()
  const [searchParams] = useSearchParams()
  const locationState = location.state as LocationState | null

  // Derive target tenant slug exclusively from the URL / router parameter, fallback to query / state
  const activeTenantSlug =
    urlTenantSlug?.trim().toLowerCase() ||
    locationState?.tenantSlug ||
    searchParams.get('tenant') ||
    searchParams.get('tenantSlug') ||
    ''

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
      const response = await authService.login({
        tenantSlug: activeTenantSlug,
        usernameOrEmail: parsed.data.email,
        password: parsed.data.password,
        rememberMe,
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
        rememberMe,
        user: {
          userId: response.userId,
          username: response.username,
          displayName: response.displayName,
          firstName: response.firstName,
          lastName: response.lastName,
          email: response.email,
          tenantId: response.tenantId,
          tenantSlug: resolvedSlug,
          scope: (response as any).scope || 'TENANT',
          roles: rawRoles,
          permissions: response.permissions,
        },
      })

      let targetRoute = locationState?.from?.pathname || (resolvedSlug ? routePaths.tenant.dashboard(resolvedSlug) : routePaths.dashboard)
      if (isPlatformAdmin) {
        targetRoute = routePaths.platform.dashboard
      } else if (isTenantAdmin && resolvedSlug) {
        targetRoute = routePaths.tenant.admin(resolvedSlug)
      } else if (isModerator && resolvedSlug) {
        targetRoute = routePaths.tenant.moderator(resolvedSlug)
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

  const signupLink = activeTenantSlug ? routePaths.tenant.signup(activeTenantSlug) : routePaths.register
  const forgotPasswordLink = activeTenantSlug ? routePaths.tenant.forgotPassword(activeTenantSlug) : routePaths.forgotPassword

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to continue your discussions">
      {locationState?.message && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <Check size={16} className="shrink-0 text-emerald-400" />
          <span>{locationState.message}</span>
        </div>
      )}

      {activeTenantSlug && (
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
        <GoogleButton tenantSlug={activeTenantSlug} />
        <AuthDivider />

        <div className="space-y-[19px]">
          <AuthField
            autoComplete="username"
            error={fieldErrors.email}
            icon={Mail}
            label="Email address or Username"
            name="email"
            placeholder="you@example.com or username"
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
            to={forgotPasswordLink}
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
          to={signupLink}
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}
