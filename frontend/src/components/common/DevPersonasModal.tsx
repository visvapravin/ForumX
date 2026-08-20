import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Shield, Crown, User, CheckCircle2 } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { authService } from '../../services/authService'
import { useAuthStore } from '../../store/authStore'

type DevPersonasModalProps = {
  isOpen: boolean
  onClose: () => void
}

export const DevPersonasModal = ({ isOpen, onClose }: DevPersonasModalProps) => {
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.user)
  const setSession = useAuthStore((state) => state.setSession)
  const [loadingPersona, setLoadingPersona] = useState<string | null>(null)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleSwitchPersona = async (email: string, pass: string, targetPath: string, personaName: string) => {
    setLoadingPersona(personaName)
    setError('')
    try {
      const response = await authService.login({
        tenantSlug: 'default',
        usernameOrEmail: email,
        password: pass,
        rememberMe: true,
      })

      setSession({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        rememberMe: true,
        user: {
          userId: response.userId,
          username: response.username,
          displayName: response.displayName,
          firstName: response.firstName,
          lastName: response.lastName,
          email: response.email,
          tenantId: response.tenantId,
          tenantSlug: response.tenantSlug || 'default',
          scope: (response as any).scope || 'TENANT',
          roles: response.roles,
          permissions: response.permissions,
        },
      })

      onClose()
      navigate(targetPath, { replace: true })
    } catch (err: any) {
      setError(`Could not switch to ${personaName}: ${err?.message ?? 'Login failed'}`)
    } finally {
      setLoadingPersona(null)
    }
  }

  const currentRole = currentUser?.roles?.[0]?.replace('ROLE_', '') ?? 'USER'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#20345b] bg-[#0c1629] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1e2d40] pb-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#2563eb]/20 text-[#60a5fa]">
              &lt;&gt;
            </span>
            <div>
              <h2 className="text-base font-bold text-white">Dev Personas Switcher</h2>
              <p className="text-xs text-[#8fb7ee]">Switch active login session for live testing</p>
            </div>
          </div>
          <button
            className="flex size-7 items-center justify-center rounded-full text-slate-400 hover:bg-[#1a2b48] hover:text-white"
            type="button"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {error ? (
          <div className="mt-3 rounded-lg bg-red-500/10 p-3 text-xs text-red-400 border border-red-500/20">
            {error}
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {/* Customer / Regular User Persona */}
          <div
            className={[
              'flex items-center justify-between rounded-xl border p-3.5 transition cursor-pointer',
              currentRole === 'USER'
                ? 'border-[#2563eb] bg-[#172746]'
                : 'border-[#1e2d40] bg-[#0f1d35] hover:border-[#3b82f6]/50',
            ].join(' ')}
            onClick={() => handleSwitchPersona('shreyas13@gmail.com', 'Shreyas@13', routePaths.dashboard, 'Customer')}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-blue-500/10 text-blue-400">
                <User size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Customer View</span>
                  {currentRole === 'USER' && (
                    <span className="flex items-center gap-1 rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-semibold text-blue-300">
                      <CheckCircle2 size={10} /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8fb7ee]">Standard User Feed & Questions</p>
              </div>
            </div>
            <button
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
              disabled={loadingPersona !== null}
              type="button"
            >
              {loadingPersona === 'Customer' ? 'Switching...' : 'Switch'}
            </button>
          </div>

          {/* Moderator Persona */}
          <div
            className={[
              'flex items-center justify-between rounded-xl border p-3.5 transition cursor-pointer',
              currentRole === 'MODERATOR'
                ? 'border-[#9333ea] bg-[#27153f]'
                : 'border-[#1e2d40] bg-[#0f1d35] hover:border-[#a855f7]/50',
            ].join(' ')}
            onClick={() => handleSwitchPersona('shreyas13@gmail.com', 'Shreyas@13', routePaths.moderator, 'Moderator')}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-purple-500/10 text-purple-400">
                <Shield size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Moderator Console</span>
                  {currentRole === 'MODERATOR' && (
                    <span className="flex items-center gap-1 rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold text-purple-300">
                      <CheckCircle2 size={10} /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8fb7ee]">shreyas13@gmail.com · Support Operations</p>
              </div>
            </div>
            <button
              className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
              disabled={loadingPersona !== null}
              type="button"
            >
              {loadingPersona === 'Moderator' ? 'Switching...' : 'Switch'}
            </button>
          </div>

          {/* Admin Persona */}
          <div
            className={[
              'flex items-center justify-between rounded-xl border p-3.5 transition cursor-pointer',
              currentRole === 'ADMIN'
                ? 'border-[#eab308] bg-[#2d250d]'
                : 'border-[#1e2d40] bg-[#0f1d35] hover:border-[#eab308]/50',
            ].join(' ')}
            onClick={() => handleSwitchPersona('Shreyas', 'Shreyas@13', routePaths.admin, 'Admin')}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-400">
                <Crown size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Admin Governance</span>
                  {currentRole === 'ADMIN' && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      <CheckCircle2 size={10} /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#8fb7ee]">Shreyas1331@gmail.com · Platform Control</p>
              </div>
            </div>
            <button
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-500 disabled:opacity-50"
              disabled={loadingPersona !== null}
              type="button"
            >
              {loadingPersona === 'Admin' ? 'Switching...' : 'Switch'}
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-[#1e2d40] pt-4 text-center">
          <p className="text-[11px] text-[#5a6a7e]">
            Dev Personas allow instant token exchange between pre-seeded test accounts.
          </p>
        </div>
      </div>
    </div>
  )
}
