import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthCard } from '../../components/auth/AuthCard'
import { routePaths } from '../../routes/routePaths'
import { authService, type AuthApiError } from '../../services/authService'

export const VerifyEmailPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [error, setError] = useState(token ? '' : 'Verification token is missing.')

  useEffect(() => {
    if (!token) {
      return
    }

    const verifyEmail = async () => {
      try {
        const response = await authService.verifyRegistrationEmail(token)
        navigate(routePaths.register, {
          replace: true,
          state: { verifiedEmail: response.email, message: 'Email verified. Complete your account details.' },
        })
      } catch (verifyError) {
        const authError = verifyError as AuthApiError
        setError(authError.message)
      }
    }

    void verifyEmail()
  }, [navigate, token])

  return (
    <AuthCard title="Verifying email" subtitle="Please wait while we confirm your account.">
      <div className="mt-8 text-center">
        {error ? (
          <>
            <p className="text-[14px] text-[#ff8f8f]">{error}</p>
            <Link className="mt-5 inline-flex text-[14px] font-extrabold text-[#2563eb]" to={routePaths.register}>
              Back to register
            </Link>
          </>
        ) : (
          <p className="text-[14px] text-[#9cc5fb]">Verifying your email address...</p>
        )}
      </div>
    </AuthCard>
  )
}
