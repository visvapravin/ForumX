import { useEffect, useState } from 'react'
import { Mail, Phone, User, Building2, ShieldCheck, Calendar } from 'lucide-react'
import { authService } from '../../services/authService'
import { UserAvatar } from '../../components/dashboard/UserAvatar'

type ProfileData = {
  userId: number
  username: string
  email: string
  tenantId: number
  tenantSlug: string
  active: boolean
  enabled: boolean
  accountNonLocked?: boolean
  accountNonExpired?: boolean
  credentialsNonExpired?: boolean
  roles: string[]
  permissions: string[]
}

const Field = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>
  label: string
  value?: string | number | null
}) => (
  <div className="flex items-start gap-3 rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3">
    <Icon className="mt-0.5 shrink-0 text-[var(--accent)]" size={16} />
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      <p className="mt-0.5 text-[14px] font-medium text-[var(--text-primary)]">
        {value != null && String(value).trim() ? String(value) : <span className="italic text-[var(--text-muted)]">Not provided</span>}
      </p>
    </div>
  </div>
)

export const ProfilePage = () => {
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    authService
      .getMe()
      .then((data) => {
        setProfile({
          ...data,
          tenantSlug: data.tenantSlug || 'default',
        })
      })
      .catch((err) => setError(err?.message ?? 'Failed to load profile.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--text-muted)]">
        Loading profile...
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex items-center justify-center py-20 text-[#ff8f8f]">
        {error || 'Profile not found.'}
      </div>
    )
  }

  const displayName = profile.username

  return (
    <div className="mx-auto max-w-[680px] space-y-6 px-4 pb-10">
      {/* ── Header ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-5 rounded-[18px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
        <UserAvatar name={displayName} size="lg" />
        <div>
          <h1 className="text-[22px] font-bold text-[var(--text-primary)]">{displayName}</h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">@{profile.username}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profile.roles ?? []).map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1 rounded-full bg-[#2563eb]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb]"
              >
                <ShieldCheck size={11} />
                {role}
              </span>
            ))}
            <span
              className={[
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                profile.active !== false
                  ? 'bg-[#16a34a]/10 text-[#16a34a]'
                  : 'bg-[#dc2626]/10 text-[#dc2626]',
              ].join(' ')}
            >
              {profile.active !== false ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Account Information ───────────────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-[13px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
          Account Information
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon={User} label="Username" value={`@${profile.username}`} />
          <Field icon={Mail} label="Email Address" value={profile.email} />
          <Field icon={Building2} label="Tenant Organization" value={profile.tenantSlug || 'default'} />
          <Field icon={Calendar} label="User ID" value={`#${profile.userId}`} />
        </div>
      </section>

      {/* ── System Permissions ────────────────────────────────────────── */}
      {profile.permissions && profile.permissions.length > 0 ? (
        <section>
          <h2 className="mb-3 text-[13px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
            Granted Permissions
          </h2>
          <div className="flex flex-wrap gap-2 rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            {profile.permissions.map((perm) => (
              <span
                key={perm}
                className="rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-mono text-[var(--text-secondary)]"
              >
                {perm}
              </span>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
