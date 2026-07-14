import { Link } from 'react-router-dom'
import { Check, LockKeyhole, Mail } from 'lucide-react'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthDivider } from '../../components/auth/AuthDivider'
import { AuthField } from '../../components/auth/AuthField'
import { GoogleButton } from '../../components/auth/GoogleButton'
import { routePaths } from '../../routes/routePaths'

export const LoginPage = () => (
  <AuthCard title="Welcome back" subtitle="Sign in to continue your discussions">
    <form className="mt-[38px]" noValidate>
      <GoogleButton />
      <AuthDivider />

      <div className="space-y-[19px]">
        <AuthField icon={Mail} label="Email address" placeholder="you@example.com" type="email" />
        <AuthField
          icon={LockKeyhole}
          label="Password"
          placeholder="Enter your password"
          showPasswordToggle
          type="password"
        />
      </div>

      <div className="mt-[13px] flex items-center justify-between gap-4 text-[16px]">
        <label className="flex cursor-pointer items-center gap-2 text-[#9cc5fb]">
          <input
            className="peer sr-only"
            type="checkbox"
          />
          <span className="flex size-5 items-center justify-center rounded-[5px] border border-[#24426d] bg-[#0a1325] text-transparent transition peer-checked:border-[#347bff] peer-checked:bg-[#347bff] peer-checked:text-white">
            <Check aria-hidden="true" size={14} strokeWidth={3} />
          </span>
          Remember me
        </label>
        <Link className="font-medium text-[#2e7bff]" to={routePaths.login}>
          Forgot password?
        </Link>
      </div>

      <button
        className="mt-[28px] h-[56px] w-full rounded-[10px] bg-gradient-to-r from-[#3f82f4] to-[#235bd8] text-[16px] font-black text-white [text-shadow:0_2px_0_rgba(51,86,158,0.68)] shadow-[0_14px_32px_rgba(38,104,226,0.35)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78a9ff]"
        type="button"
      >
        Sign in to ForumX
      </button>
    </form>

    <p className="mt-[28px] text-center text-[16px] text-[#9cc5fb]">
      Don&apos;t have an account?{' '}
      <Link className="font-extrabold text-[#2e7bff]" to={routePaths.register}>
        Create an account
      </Link>
    </p>
  </AuthCard>
)
