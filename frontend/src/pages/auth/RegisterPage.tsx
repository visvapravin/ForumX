import { Link } from 'react-router-dom'
import { Check, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthDivider } from '../../components/auth/AuthDivider'
import { AuthField } from '../../components/auth/AuthField'
import { GoogleButton } from '../../components/auth/GoogleButton'
import { routePaths } from '../../routes/routePaths'

export const RegisterPage = () => (
  <AuthCard compact title="Create your account" subtitle="Join the community — ask, answer, and explore.">
    <form className="mt-[23px]" noValidate>
      <GoogleButton compact />
      <AuthDivider compact />

      <div className="space-y-[14px]">
        <AuthField compact icon={UserRound} label="Full name" placeholder="Your full name" type="text" />
        <AuthField compact icon={Mail} label="Email address" placeholder="you@example.com" type="email" />
        <AuthField
          compact
          icon={LockKeyhole}
          label="Password"
          placeholder="Create a strong password"
          showPasswordToggle
          type="password"
        />
        <AuthField
          compact
          icon={LockKeyhole}
          label="Confirm password"
          placeholder="Re-enter your password"
          showPasswordToggle
          type="password"
        />
      </div>

      <label className="mt-[13px] flex cursor-pointer items-center gap-2 text-[11px] text-[#9cc5fb]">
        <input
          className="peer sr-only"
          type="checkbox"
        />
        <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-[#24426d] bg-[#0a1325] text-transparent transition peer-checked:border-[#347bff] peer-checked:bg-[#347bff] peer-checked:text-white">
          <Check aria-hidden="true" size={11} strokeWidth={3} />
        </span>
        <span>
          I agree to the{' '}
          <Link className="font-extrabold text-[#2e7bff]" to={routePaths.register}>
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link className="font-extrabold text-[#2e7bff]" to={routePaths.register}>
            Privacy Policy
          </Link>
        </span>
      </label>

      <button
        className="mt-[17px] h-[38px] w-full rounded-[7px] bg-gradient-to-r from-[#3f82f4] to-[#235bd8] text-[11px] font-black text-white [text-shadow:0_2px_0_rgba(51,86,158,0.68)] shadow-[0_12px_28px_rgba(38,104,226,0.32)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78a9ff]"
        type="button"
      >
        Create Account
      </button>
    </form>

    <p className="mt-[20px] text-center text-[12px] text-[#9cc5fb]">
      Already have an account?{' '}
      <Link className="font-extrabold text-[#2e7bff]" to={routePaths.login}>
        Sign in
      </Link>
    </p>
  </AuthCard>
)
