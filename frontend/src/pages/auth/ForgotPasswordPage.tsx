import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { z } from 'zod'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { routePaths } from '../../routes/routePaths'
import { authService } from '../../services/authService'

const schema = z.object({
  email: z.string().trim().min(1, 'Email address is required').email('Enter a valid email address'),
})

export const ForgotPasswordPage = () => {
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sentEmail, setSentEmail] = useState('')

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setFieldError('')

    const formData = new FormData(event.currentTarget)
    const parsed = schema.safeParse({ email: formData.get('email') })

    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.email?.[0] ?? '')
      return
    }

    setIsSubmitting(true)

    try {
      await authService.forgotPassword(parsed.data.email)
      setSentEmail(parsed.data.email)
      setSubmitted(true)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <AuthCard
        compact
        subtitle="Check your inbox for the reset link"
        title="Check your email"
      >
        <div className="mt-[28px] space-y-[16px] text-center">
          {/* Mail icon circle */}
          <div className="mx-auto flex size-[56px] items-center justify-center rounded-full bg-[#0f1f3d] ring-2 ring-[#1e3a6e]">
            <Mail aria-hidden className="text-[#2563eb]" size={26} />
          </div>

          <p className="text-[13px] leading-relaxed text-[#8fb7ee]">
            If an account exists for{' '}
            <span className="font-semibold text-[#c3d5f2]">{sentEmail}</span>, we sent a
            password reset link. It expires in 30 minutes.
          </p>

          <p className="text-[12px] text-[#5f7aa5]">
            Didn't receive it? Check your spam folder or{' '}
            <button
              className="font-semibold text-[#2563eb] hover:underline"
              type="button"
              onClick={() => setSubmitted(false)}
            >
              try again
            </button>
            .
          </p>
        </div>

        <p className="mt-[28px] text-center text-[12px] text-[#9cc5fb]">
          <Link className="font-extrabold text-[#2563eb]" to={routePaths.login}>
            ← Back to sign in
          </Link>
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      compact
      subtitle="Enter your email and we'll send you a reset link"
      title="Forgot your password?"
    >
      <form className="mt-[23px]" noValidate onSubmit={handleSubmit}>
        <div className="space-y-[14px]">
          <AuthField
            autoComplete="email"
            error={fieldError}
            icon={Mail}
            label="Email address"
            name="email"
            placeholder="you@example.com"
            type="email"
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
          {isSubmitting ? 'Sending...' : 'Reset password'}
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
