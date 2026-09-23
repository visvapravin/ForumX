import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, LockKeyhole, UserRound, ArrowRight } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { routePaths } from '../../routes/routePaths'
import { authService, type AuthApiError } from '../../services/authService'
import { useAuthStore } from '../../store/authStore'

const platformLoginSchema = z.object({
  usernameOrEmail: z.string().trim().min(1, 'Username or email is required'),
  password: z.string().min(1, 'Password is required'),
})

export const PlatformLoginPage = () => {
  const navigate = useNavigate()
  const setSession = useAuthStore((state) => state.setSession)

  const [usernameOrEmail, setUsernameOrEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'usernameOrEmail' | 'password', string>>>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const parsed = platformLoginSchema.safeParse({
      usernameOrEmail,
      password,
    })

    if (!parsed.success) {
      setFieldErrors({
        usernameOrEmail: parsed.error.flatten().fieldErrors.usernameOrEmail?.[0],
        password: parsed.error.flatten().fieldErrors.password?.[0],
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await authService.platformLogin({
        usernameOrEmail: parsed.data.usernameOrEmail,
        password: parsed.data.password,
      })

      const rawRoles = response.roles ?? []
      const isPlatformAdmin = rawRoles.some((r) => r.toUpperCase().includes('PLATFORM_ADMIN'))

      if (!isPlatformAdmin) {
        setFormError('Access restricted. Only Platform Administrators may sign in here.')
        setIsSubmitting(false)
        return
      }

      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        rememberMe: true,
        user: {
          userId: response.userId,
          username: response.username,
          displayName: response.displayName || response.username,
          firstName: response.firstName,
          lastName: response.lastName,
          email: response.email,
          tenantId: undefined,
          tenantSlug: undefined,
          scope: 'PLATFORM',
          roles: rawRoles,
          permissions: response.permissions,
        },
      })

      navigate(routePaths.platform.dashboard, { replace: true })
    } catch (error) {
      const authError = error as AuthApiError
      setFormError(authError.message || 'Invalid platform administrator credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Platform Administration"
      subtitle="Authorized platform personnel only. Manage tenants, subscriptions, and system operations."
    >
      <div className="mb-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs font-semibold text-indigo-300 flex items-center gap-2">
        <ShieldCheck size={16} className="shrink-0 text-indigo-400" />
        <span>Platform-scoped access session</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-300">
            {formError}
          </div>
        )}

        <AuthField
          label="Administrator Username or Email"
          name="usernameOrEmail"
          type="text"
          value={usernameOrEmail}
          onChange={(e) => setUsernameOrEmail(e.target.value)}
          placeholder="admin@forumx.local"
          icon={UserRound}
          error={fieldErrors.usernameOrEmail}
          disabled={isSubmitting}
        />

        <AuthField
          label="Password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter administrator password"
          icon={LockKeyhole}
          error={fieldErrors.password}
          disabled={isSubmitting}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="relative mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-indigo-600 active:scale-[0.99] disabled:opacity-50"
        >
          <span>{isSubmitting ? 'Authenticating...' : 'Sign In as Platform Admin'}</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </AuthCard>
  )
}
