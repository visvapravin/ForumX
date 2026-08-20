import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Shield, Building2, LockKeyhole, User, CheckCircle, AlertTriangle, ArrowRight, Loader2, Sparkles } from 'lucide-react'
import {
  invitationService,
  type ValidateTenantAdminInvitationResponse,
  type ValidateModeratorInvitationResponse,
} from '../../services/invitationService'
import { routePaths } from '../../routes/routePaths'
import { AuthCard } from '../../components/auth/AuthCard'
import { AuthField } from '../../components/auth/AuthField'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'

type InvitationType = 'TENANT_ADMIN' | 'MODERATOR' | 'UNKNOWN'

export const AcceptInvitationPage = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [invitationType, setInvitationType] = useState<InvitationType>('UNKNOWN')
  const [validationData, setValidationData] = useState<
    ValidateTenantAdminInvitationResponse | ValidateModeratorInvitationResponse | null
  >(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Form states
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  useEffect(() => {
    if (!token.trim()) {
      setLoading(false)
      setErrorMsg('No invitation token was provided in the URL. Please use the link sent to your email.')
      return
    }

    const validate = async () => {
      setLoading(true)
      setErrorMsg('')

      // 1. Try Tenant Admin validation first
      try {
        const tenantAdminRes = await invitationService.validateTenantAdminInvitation(token.trim())
        if (tenantAdminRes && tenantAdminRes.valid) {
          setInvitationType('TENANT_ADMIN')
          setValidationData(tenantAdminRes)
          setLoading(false)
          return
        }
      } catch {
        // Fall through to Moderator validation
      }

      // 2. Try Moderator validation
      try {
        const modRes = await invitationService.validateModeratorInvitation(token.trim())
        if (modRes && modRes.valid) {
          setInvitationType('MODERATOR')
          setValidationData(modRes)
          setLoading(false)
          return
        }
      } catch {
        // Both failed
      }

      setLoading(false)
      setErrorMsg('This invitation link is invalid, has expired, or has already been accepted.')
    }

    validate()
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (!username.trim() || username.trim().length < 3) {
      setFormError('Username must be at least 3 characters.')
      return
    }

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      if (invitationType === 'TENANT_ADMIN') {
        const res = await invitationService.acceptTenantAdminInvitation({
          token: token.trim(),
          username: username.trim(),
          password,
          confirmPassword,
          displayName: displayName.trim() || undefined,
        })

        // Purge any stale session (e.g. previous Platform Admin session in same browser)
        useAuthStore.getState().clearSession()
        tokenStorage.clear()

        setSuccess(true)
        setSuccessMsg(res.message || 'Tenant Administrator account provisioned successfully!')
        setTimeout(() => {
          navigate(routePaths.login, {
            replace: true,
            state: {
              message: res.message || 'Tenant Administrator account activated! Please sign in with your credentials.',
              tenantSlug: res.tenantSlug,
              username: res.username,
            },
          })
        }, 2200)
      } else if (invitationType === 'MODERATOR') {
        const res = await invitationService.acceptModeratorInvitation({
          token: token.trim(),
          username: username.trim(),
          password,
          confirmPassword,
        })

        // Purge any stale session
        useAuthStore.getState().clearSession()
        tokenStorage.clear()

        setSuccess(true)
        setSuccessMsg(res.message || 'Your Moderator account has been created successfully!')
        setTimeout(() => {
          navigate(routePaths.login, {
            replace: true,
            state: {
              message: 'Moderator account activated! Please sign in with your credentials.',
              tenantSlug: res.tenantSlug,
              username: res.username,
            },
          })
        }, 2200)
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.data?.message ||
        err.message ||
        'Failed to accept invitation. Please check your details and try again.'
      setFormError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <Loader2 size={36} className="animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-semibold text-[var(--color-text-secondary)]">Validating invitation token...</p>
      </div>
    )
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-md p-6">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center shadow-xl backdrop-blur-md">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400 mb-3">
            <AlertTriangle size={24} />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">Invalid or Expired Link</h2>
          <p className="text-xs text-rose-200/80 mb-6">{errorMsg}</p>
          <Link
            to={routePaths.login}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500"
          >
            Back to Sign In <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="mx-auto max-w-md p-6">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center shadow-xl backdrop-blur-md">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 mb-3">
            <CheckCircle size={26} />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">Account Ready!</h2>
          <p className="text-xs text-emerald-200/80 mb-4">{successMsg}</p>
          <div className="flex items-center justify-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <Loader2 size={14} className="animate-spin" /> Redirecting to sign in...
          </div>
        </div>
      </div>
    )
  }

  const isTenantAdmin = invitationType === 'TENANT_ADMIN'

  return (
    <AuthCard
      title={isTenantAdmin ? 'Set Up Tenant Admin Account' : 'Accept Moderator Invitation'}
      subtitle={`Join workspace "${validationData?.tenantName || 'ForumX Workspace'}"`}
    >
      <div className="mt-4 mb-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3.5 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 text-blue-400">
          {isTenantAdmin ? <Building2 size={18} /> : <Shield size={18} />}
        </div>
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white truncate">{validationData?.email}</span>
            <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-blue-300">
              {isTenantAdmin ? 'Tenant Admin' : 'Moderator'}
            </span>
          </div>
          <p className="text-[11px] text-[var(--color-text-secondary)] truncate">
            Workspace: <span className="font-mono text-amber-300">{validationData?.tenantSlug}</span>
          </p>
        </div>
      </div>

      {formError && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-300 text-left flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <AuthField
          icon={User}
          label="Choose Username"
          name="username"
          placeholder="e.g. alex_admin"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        {isTenantAdmin && (
          <AuthField
            icon={Sparkles}
            label="Display Name (Optional)"
            name="displayName"
            placeholder="e.g. Alex Vance"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        )}

        <AuthField
          icon={LockKeyhole}
          label="Create Password"
          name="password"
          placeholder="At least 8 characters"
          showPasswordToggle
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <AuthField
          icon={LockKeyhole}
          label="Confirm Password"
          name="confirmPassword"
          placeholder="Re-enter password"
          showPasswordToggle
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500 disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>Activating Account...</span>
            </>
          ) : (
            <>
              <span>Complete Setup & Onboard</span>
              <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>
    </AuthCard>
  )
}
