import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { LockKeyhole, Mail, UserRound, Building2 } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { routePaths } from '../../routes/routePaths'
import { authService, type AuthApiError } from '../../services/authService'

type RegisterStep = 'form' | 'sent'

type RegisterLocationState = {
  verifiedEmail?: string
  message?: string
  tenantSlug?: string
}

type RegisterFieldName = 'username' | 'email' | 'password' | 'confirmPassword'

type RegisterFieldErrors = Partial<Record<RegisterFieldName, string>>

const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must not exceed 50 characters')
      .regex(/^[a-zA-Z0-9._-]+$/, 'Only letters, numbers, dots, hyphens, and underscores allowed'),
    email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const normalizeEmail = (v: string) => v.trim().toLowerCase()

const mapValidationErrors = (e: Record<string, string>): RegisterFieldErrors => ({
  username: e.username,
  email: e.email,
  password: e.password,
  confirmPassword: e.confirmPassword,
})

export const RegisterPage = () => {
  const location = useLocation()
  const { tenantSlug: urlTenantSlug } = useParams<{ tenantSlug?: string }>()
  const [searchParams] = useSearchParams()
  const locationState = (location.state as RegisterLocationState | null) ?? null

  const activeTenantSlug =
    urlTenantSlug?.trim().toLowerCase() ||
    locationState?.tenantSlug ||
    searchParams.get('tenant') ||
    searchParams.get('tenantSlug') ||
    ''

  const [step, setStep] = useState<RegisterStep>('form')
  const [email, setEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [resendSuccess, setResendSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const formData = new FormData(event.currentTarget)
    const parsed = registerSchema.safeParse({
      username: formData.get('username'),
      email: formData.get('email'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
    })

    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors
      setFieldErrors({
        username: fe.username?.[0],
        email: fe.email?.[0],
        password: fe.password?.[0],
        confirmPassword: fe.confirmPassword?.[0],
      })
      return
    }

    setIsSubmitting(true)
    try {
      const normalizedEmail = normalizeEmail(parsed.data.email)
      await authService.register({
        tenantSlug: activeTenantSlug,
        username: parsed.data.username.trim(),
        email: normalizedEmail,
        password: parsed.data.password,
        confirmPassword: parsed.data.confirmPassword,
      })
      setEmail(normalizedEmail)
      setStep('sent')
    } catch (error) {
      const authError = error as AuthApiError
      setFieldErrors(mapValidationErrors(authError.validationErrors ?? {}))
      setFormError(authError.message || 'Registration failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    if (!email) return
    setFormError('')
    setResendSuccess('')
    setIsResending(true)
    try {
      await authService.resendVerification({ email })
      setResendSuccess('Verification email resent successfully. Please check your inbox.')
    } catch (error) {
      const authError = error as AuthApiError
      setFormError(authError.message || 'Failed to resend verification email.')
    } finally {
      setIsResending(false)
    }
  }

  const loginLink = activeTenantSlug ? routePaths.tenant.login(activeTenantSlug) : routePaths.login

  return (
    <AuthCard
      compact
      subtitle={
        step === 'form'
          ? 'Create your account to start discussions'
          : 'Check your inbox and click the verification link'
      }
      title={step === 'form' ? 'Create your account' : 'Verify your email'}
    >
      {activeTenantSlug && (
        <div className="mb-3 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-medium text-blue-300 flex items-center gap-2">
          <Building2 size={14} className="shrink-0 text-blue-400" />
          <span>
            Registering for workspace: <span className="font-mono font-bold text-amber-300">{activeTenantSlug}</span>
          </span>
        </div>
      )}

      {/* ── Registration Form ────────────────────────────────────────── */}
      {step === 'form' ? (
        <form className="mt-[23px]" noValidate onSubmit={handleRegister}>
          {locationState?.message ? (
            <p className="mb-3 text-center text-[12px] text-[#9cc5fb]">{locationState.message}</p>
          ) : null}

          <div className="space-y-[12px]">
            <AuthField
              compact
              autoComplete="username"
              error={fieldErrors.username}
              icon={UserRound}
              label="Username"
              name="username"
              placeholder="johndoe"
              type="text"
            />
            <AuthField
              compact
              autoComplete="email"
              error={fieldErrors.email}
              icon={Mail}
              label="Email address"
              name="email"
              placeholder="you@example.com"
              type="email"
            />
            <AuthField
              compact
              autoComplete="new-password"
              error={fieldErrors.password}
              icon={LockKeyhole}
              label="Password"
              name="password"
              placeholder="Create a password (min. 8 characters)"
              showPasswordToggle
              type="password"
            />
            <AuthField
              compact
              autoComplete="new-password"
              error={fieldErrors.confirmPassword}
              icon={LockKeyhole}
              label="Confirm password"
              name="confirmPassword"
              placeholder="Re-enter your password"
              showPasswordToggle
              type="password"
            />
          </div>

          {formError ? (
            <p className="mt-3 text-center text-[12px] text-[#ff8f8f]">{formError}</p>
          ) : null}

          <button
            className="mt-[17px] h-[38px] w-full rounded-[7px] bg-gradient-to-r from-[#3f82f4] to-[#235bd8] text-[11px] font-black text-white [text-shadow:0_2px_0_rgba(51,86,158,0.68)] shadow-[0_12px_28px_rgba(38,104,226,0.32)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78a9ff]"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>

          <p className="mt-[18px] text-center text-[12px] text-[#9cc5fb]">
            Already have an account?{' '}
            <Link className="font-extrabold text-[#2563eb]" to={loginLink}>
              Sign in
            </Link>
          </p>
        </form>
      ) : null}

      {/* ── Step 2: Check your inbox & resend ───────────────────────────── */}
      {step === 'sent' ? (
        <div className="mt-[28px] space-y-[16px] text-center">
          <div className="mx-auto flex size-[56px] items-center justify-center rounded-full bg-[#0f1f3d] ring-2 ring-[#1e3a6e]">
            <Mail aria-hidden className="text-[#2563eb]" size={26} />
          </div>

          <p className="text-[13px] leading-relaxed text-[#8fb7ee]">
            We sent a verification link to{' '}
            <span className="font-semibold text-[#c3d5f2]">{email}</span>.
            <br />
            Click the link in the email to verify your account and sign in.
          </p>

          {resendSuccess ? (
            <p className="text-[12px] text-[#8ff0b3]">{resendSuccess}</p>
          ) : null}
          {formError ? (
            <p className="text-[12px] text-[#ff8f8f]">{formError}</p>
          ) : null}

          <p className="text-[12px] text-[#5f7aa5]">
            Didn't receive it? Check spam or{' '}
            <button
              className="font-semibold text-[#2563eb] hover:underline disabled:opacity-50"
              disabled={isResending}
              type="button"
              onClick={handleResendVerification}
            >
              {isResending ? 'Resending...' : 'resend verification email'}
            </button>
            .
          </p>

          <p className="text-[12px] text-[#5f7aa5]">
            Already verified?{' '}
            <Link className="font-extrabold text-[#2563eb]" to={loginLink}>
              Sign in
            </Link>
          </p>
        </div>
      ) : null}
    </AuthCard>
  )
}
