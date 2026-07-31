import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { PhoneField } from '../../components/auth/PhoneField'
import { env } from '../../config/env'
import { routePaths } from '../../routes/routePaths'
import { authService, type AuthApiError } from '../../services/authService'

// Step 1: 'email'   — enter email, click Send Verification Link
// Step 2: 'sent'    — "check your inbox" waiting screen
// Step 3: 'details' — arrived here via email link with verified email in location state
type RegisterStep = 'email' | 'sent' | 'details'

type RegisterLocationState = {
  verifiedEmail?: string
  message?: string
}

type RegisterFieldName =
  | 'email'
  | 'firstName'
  | 'lastName'
  | 'dateOfBirth'
  | 'phoneNumber'
  | 'company'
  | 'companyEmail'
  | 'password'
  | 'confirmPassword'

type RegisterFieldErrors = Partial<Record<RegisterFieldName, string>>

const emailSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
})

const detailsSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100, 'First name must not exceed 100 characters'),
    lastName: z.string().trim().min(1, 'Last name is required').max(100, 'Last name must not exceed 100 characters'),
    dateOfBirth: z.string().trim().min(1, 'Date of birth is required'),
    phoneNumber: z
      .string()
      .trim()
      .min(1, 'Mobile number is required')
      .regex(/^\+\d{1,4}\d{10}$/, 'Enter a valid 10-digit mobile number with country code'),
    company: z.string().trim().min(1, 'Company is required').max(150, 'Company must not exceed 150 characters'),
    companyEmail: z.string().trim().min(1, 'Company email address is required').email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

const normalizeEmail = (v: string) => v.trim().toLowerCase()

const mapValidationErrors = (e: Record<string, string>): RegisterFieldErrors => ({
  firstName: e.firstName,
  lastName: e.lastName,
  dateOfBirth: e.dateOfBirth,
  phoneNumber: e.phoneNumber,
  company: e.company,
  companyEmail: e.companyEmail,
  password: e.password,
  confirmPassword: e.confirmPassword,
})

export const RegisterPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = (location.state as RegisterLocationState | null) ?? null

  // If we arrived via email link, jump straight to details
  const [step, setStep] = useState<RegisterStep>(() =>
    locationState?.verifiedEmail ? 'details' : 'email',
  )
  const [email, setEmail] = useState(() => locationState?.verifiedEmail ?? '')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)

  const activeEmail = locationState?.verifiedEmail ?? email
  const detailsInfoMessage = locationState?.message ?? ''

  // ── Step 1: Send verification link ──────────────────────────────────
  const handleSendLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})
    setAlreadyRegistered(false)

    const formData = new FormData(event.currentTarget)
    const parsed = emailSchema.safeParse({ email: formData.get('email') })

    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.flatten().fieldErrors.email?.[0] })
      return
    }

    setIsSending(true)
    try {
      const normalizedEmail = normalizeEmail(parsed.data.email)
      await authService.sendRegistrationVerification({
        tenantSlug: env.defaultTenantSlug,
        email: normalizedEmail,
      })
      setEmail(normalizedEmail)
      setStep('sent')
    } catch (error) {
      const authError = error as { message?: string }
      const msg = authError?.message ?? 'Unable to send verification email.'
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('already registered')) {
        setAlreadyRegistered(true)
      } else {
        setFormError(msg)
      }
    } finally {
      setIsSending(false)
    }
  }

  // ── Step 3: Create account ───────────────────────────────────────────
  const handleCreateAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const formData = new FormData(event.currentTarget)
    const parsed = detailsSchema.safeParse({
      firstName: formData.get('firstName'),
      lastName: formData.get('lastName'),
      dateOfBirth: formData.get('dateOfBirth'),
      phoneNumber: formData.get('phoneNumber'),
      company: formData.get('company'),
      companyEmail: formData.get('companyEmail'),
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
    })

    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors
      setFieldErrors({
        firstName: fe.firstName?.[0],
        lastName: fe.lastName?.[0],
        dateOfBirth: fe.dateOfBirth?.[0],
        phoneNumber: fe.phoneNumber?.[0],
        company: fe.company?.[0],
        companyEmail: fe.companyEmail?.[0],
        password: fe.password?.[0],
        confirmPassword: fe.confirmPassword?.[0],
      })
      return
    }

    setIsSubmitting(true)
    try {
      await authService.completeRegistration({
        email: normalizeEmail(parsed.data.companyEmail),
        password: parsed.data.password,
        confirmPassword: parsed.data.confirmPassword,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        dateOfBirth: parsed.data.dateOfBirth,
        phoneNumber: parsed.data.phoneNumber.trim(),
      })
      navigate(routePaths.login, {
        replace: true,
        state: { message: 'Registration completed, please login.' },
      })
    } catch (error) {
      const authError = error as AuthApiError
      setFieldErrors(mapValidationErrors(authError.validationErrors ?? {}))
      setFormError(authError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      compact
      subtitle={
        step === 'email'
          ? 'Start with your email address'
          : step === 'sent'
            ? 'Check your inbox and click the link'
            : 'Complete your account details'
      }
      title={
        step === 'email'
          ? 'Create your account'
          : step === 'sent'
            ? 'Verify your email'
            : 'Complete registration'
      }
    >
      {/* ── Step 1: Email entry ─────────────────────────────────────── */}
      {step === 'email' ? (
        <form className="mt-[23px]" noValidate onSubmit={handleSendLink}>
          <div className="space-y-[14px]">
            <AuthField
              autoComplete="email"
              error={fieldErrors.email}
              icon={Mail}
              label="Email address"
              name="email"
              placeholder="you@example.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {alreadyRegistered ? (
            <p className="mt-3 text-center text-[11px] text-[#ff8f8f]">
              This email is already registered.{' '}
              <Link className="font-extrabold text-[#2563eb] underline" to={routePaths.login}>
                Sign in instead
              </Link>
            </p>
          ) : null}
          {formError ? (
            <p className="mt-3 text-center text-[11px] text-[#ff8f8f]">{formError}</p>
          ) : null}

          <button
            className="mt-[17px] h-[38px] w-full rounded-[7px] bg-gradient-to-r from-[#3f82f4] to-[#235bd8] text-[11px] font-black text-white [text-shadow:0_2px_0_rgba(51,86,158,0.68)] shadow-[0_12px_28px_rgba(38,104,226,0.32)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78a9ff]"
            disabled={isSending}
            type="submit"
          >
            {isSending ? 'Sending...' : 'Send Verification Link'}
          </button>

          <p className="mt-[18px] text-center text-[12px] text-[#9cc5fb]">
            Already have an account?{' '}
            <Link className="font-extrabold text-[#2563eb]" to={routePaths.login}>
              Sign in
            </Link>
          </p>
        </form>
      ) : null}

      {/* ── Step 2: Check your inbox ────────────────────────────────── */}
      {step === 'sent' ? (
        <div className="mt-[28px] space-y-[16px] text-center">
          {/* Mail icon */}
          <div className="mx-auto flex size-[56px] items-center justify-center rounded-full bg-[#0f1f3d] ring-2 ring-[#1e3a6e]">
            <Mail aria-hidden className="text-[#2563eb]" size={26} />
          </div>

          <p className="text-[13px] leading-relaxed text-[#8fb7ee]">
            We sent a verification link to{' '}
            <span className="font-semibold text-[#c3d5f2]">{email}</span>.
            <br />
            Click the link in the email to continue registration.
          </p>

          <p className="text-[12px] text-[#5f7aa5]">
            Didn't receive it? Check spam or{' '}
            <button
              className="font-semibold text-[#2563eb] hover:underline"
              type="button"
              onClick={() => {
                setStep('email')
                setFormError('')
              }}
            >
              try a different email
            </button>
            .
          </p>

          <p className="text-[12px] text-[#5f7aa5]">
            Already have an account?{' '}
            <Link className="font-extrabold text-[#2563eb]" to={routePaths.login}>
              Sign in
            </Link>
          </p>
        </div>
      ) : null}

      {/* ── Step 3: Details form (arrived via email link) ───────────── */}
      {step === 'details' ? (
        <form className="mt-[23px]" noValidate onSubmit={handleCreateAccount}>
          {detailsInfoMessage ? (
            <p className="mb-3 text-center text-[11px] text-[#9cc5fb]">{detailsInfoMessage}</p>
          ) : null}
          <div className="space-y-[12px]">
            <div className="grid gap-[12px] sm:grid-cols-2">
              <AuthField
                compact
                error={fieldErrors.firstName}
                icon={UserRound}
                label="First name"
                name="firstName"
                placeholder="John"
                type="text"
              />
              <AuthField
                compact
                error={fieldErrors.lastName}
                icon={UserRound}
                label="Last name"
                name="lastName"
                placeholder="Doe"
                type="text"
              />
            </div>
            <AuthField
              compact
              error={fieldErrors.dateOfBirth}
              icon={CalendarDays}
              label="Date of birth"
              name="dateOfBirth"
              type="date"
            />
            <PhoneField compact error={fieldErrors.phoneNumber} name="phoneNumber" />
            <AuthField
              compact
              error={fieldErrors.company}
              icon={UserRound}
              label="Company"
              name="company"
              placeholder="ForumX Inc."
              type="text"
            />
            <AuthField
              compact
              error={fieldErrors.companyEmail}
              icon={Mail}
              label="Email address"
              name="companyEmail"
              readOnly
              value={activeEmail}
            />
            <AuthField
              autoComplete="new-password"
              compact
              error={fieldErrors.password}
              icon={LockKeyhole}
              label="Password"
              name="password"
              placeholder="Create a strong password"
              showPasswordToggle
              type="password"
            />
            <AuthField
              autoComplete="new-password"
              compact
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
            <p className="mt-3 text-center text-[11px] text-[#ff8f8f]">{formError}</p>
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
            <Link className="font-extrabold text-[#2563eb]" to={routePaths.login}>
              Sign in
            </Link>
          </p>
        </form>
      ) : null}
    </AuthCard>
  )
}
