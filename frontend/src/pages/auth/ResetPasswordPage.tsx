import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { routePaths } from '../../routes/routePaths'
import { authService } from '../../services/authService'

const schema = z
  .object({
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((val) => val.newPassword === val.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type FieldErrors = Partial<Record<'newPassword' | 'confirmPassword', string>>

export const ResetPasswordPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // No token in URL — show a friendly error
  if (!token) {
    return (
      <AuthCard
        compact
        subtitle="The reset link appears to be missing or invalid"
        title="Invalid reset link"
      >
        <p className="mt-[20px] text-center text-[12px] text-[#9cc5fb]">
          <Link className="font-extrabold text-[#2563eb]" to={routePaths.forgotPassword}>
            Request a new reset link
          </Link>
        </p>
      </AuthCard>
    )
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldErrors({})

    const formData = new FormData(event.currentTarget)
    const parsed = schema.safeParse({
      newPassword: formData.get('newPassword'),
      confirmPassword: formData.get('confirmPassword'),
    })

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors
      setFieldErrors({
        newPassword: flat.newPassword?.[0],
        confirmPassword: flat.confirmPassword?.[0],
      })
      return
    }

    setIsSubmitting(true)

    try {
      await authService.resetPassword(token, parsed.data.newPassword, parsed.data.confirmPassword)
      navigate(routePaths.login, {
        replace: true,
        state: { message: 'Password reset successfully. Please sign in.' },
      })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthCard
      compact
      subtitle="Choose a strong new password"
      title="Reset your password"
    >
      <form className="mt-[23px]" noValidate onSubmit={handleSubmit}>
        <div className="space-y-[14px]">
          <AuthField
            autoComplete="new-password"
            compact
            error={fieldErrors.newPassword}
            icon={LockKeyhole}
            label="New password"
            name="newPassword"
            placeholder="Create a strong password"
            showPasswordToggle
            type="password"
          />
          <AuthField
            autoComplete="new-password"
            compact
            error={fieldErrors.confirmPassword}
            icon={LockKeyhole}
            label="Confirm new password"
            name="confirmPassword"
            placeholder="Re-enter your new password"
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
          {isSubmitting ? 'Resetting...' : 'Set new password'}
        </button>

        <p className="mt-[18px] text-center text-[12px] text-[#9cc5fb]">
          <Link className="font-extrabold text-[#2563eb]" to={routePaths.login}>
            ← Back to sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}
