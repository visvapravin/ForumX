import { useState, useEffect, useCallback } from 'react'
import {
  Building2,
  Search,
  Plus,
  CheckCircle,
  HardDrive,
  Users,
  Mail,
  UserPlus,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  Trash2,
  AlertTriangle,
  Clock,
  Slash,
  Copy,
  ExternalLink,
  Check,
} from 'lucide-react'
import { adminService, type WorkspaceTenant, type CreateTenantPayload } from '../../services/adminService'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'

export const TenantManagementPage = () => {
  const [tenants, setTenants] = useState<WorkspaceTenant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()
  const isPlatformAdmin = (user?.roles ?? []).some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))

  // Create Tenant Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [createForm, setCreateForm] = useState<CreateTenantPayload>({
    name: '',
    slug: '',
    subscriptionPlan: 'FREE',
    maxUsers: 50,
    storageQuotaMB: 1024,
    timezone: 'UTC',
    locale: 'en_US',
  })
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [createMsg, setCreateMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Invite Admin Modal
  const [selectedTenant, setSelectedTenant] = useState<WorkspaceTenant | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSubmitting, setInviteSubmitting] = useState(false)
  const [inviteMsg, setInviteMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Deactivate Tenant Confirmation Modal
  const [deactivatingTenant, setDeactivatingTenant] = useState<WorkspaceTenant | null>(null)
  const [deactivateSubmitting, setDeactivateSubmitting] = useState(false)
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [createdTenantResult, setCreatedTenantResult] = useState<WorkspaceTenant | null>(null)

  const copyToClipboard = (text: string, slugKey: string) => {
    navigator.clipboard.writeText(text)
    setCopiedSlug(slugKey)
    setTimeout(() => setCopiedSlug(null), 2000)
  }

  const loadTenants = useCallback(async (force = false) => {
    setLoading(true)
    setError('')
    try {
      const data = await adminService.listTenants(0, 50, force)
      setTenants(data)
    } catch {
      setError('Unable to load workspace tenants from the backend.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTenants()
  }, [loadTenants])

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.name.trim()) {
      setCreateMsg({ type: 'error', text: 'Tenant name is required.' })
      return
    }

    setCreateSubmitting(true)
    setCreateMsg(null)
    setCreatedTenantResult(null)

    const res = await adminService.createTenant({
      name: createForm.name.trim(),
      slug: createForm.slug.trim().toLowerCase(),
      subscriptionPlan: createForm.subscriptionPlan,
      maxUsers: Number(createForm.maxUsers) || 50,
      storageQuotaMB: Number(createForm.storageQuotaMB) || 1024,
      timezone: createForm.timezone || 'UTC',
      locale: createForm.locale || 'en_US',
    })

    setCreateSubmitting(false)

    if (res.success && res.data) {
      setCreatedTenantResult(res.data)
      setCreateMsg({ type: 'success', text: res.message || 'Workspace created successfully!' })
      setCreateForm({
        name: '',
        slug: '',
        subscriptionPlan: 'FREE',
        maxUsers: 50,
        storageQuotaMB: 1024,
        timezone: 'UTC',
        locale: 'en_US',
      })
      loadTenants(true)
    } else {
      setCreateMsg({ type: 'error', text: res.message })
    }
  }

  const handleInviteAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTenant || !inviteEmail.trim()) return

    setInviteSubmitting(true)
    setInviteMsg(null)

    const res = await adminService.inviteTenantAdmin(selectedTenant.id, inviteEmail.trim())
    setInviteSubmitting(false)

    if (res.success) {
      setInviteMsg({
        type: 'success',
        text: `Tenant Admin invitation dispatched to ${inviteEmail.trim()}`,
      })
      setInviteEmail('')
      setTimeout(() => {
        setSelectedTenant(null)
        setInviteMsg(null)
      }, 1800)
    } else {
      setInviteMsg({ type: 'error', text: res.message })
    }
  }

  const handleConfirmDeactivate = async () => {
    if (!deactivatingTenant) return

    setDeactivateSubmitting(true)
    setActionAlert(null)

    const res = await adminService.deactivateTenant(deactivatingTenant.id)
    setDeactivateSubmitting(false)

    if (res.success) {
      setActionAlert({
        type: 'success',
        text: `Tenant "${deactivatingTenant.name}" (${deactivatingTenant.slug}) has been deactivated successfully.`,
      })
      setDeactivatingTenant(null)
      loadTenants(true)
    } else {
      setActionAlert({
        type: 'error',
        text: res.message || 'Failed to deactivate tenant.',
      })
    }
  }

  const getStatusBadge = (status: WorkspaceTenant['status']) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
            <CheckCircle size={10} /> ACTIVE
          </span>
        )
      case 'INACTIVE':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/20">
            <Slash size={10} /> INACTIVE
          </span>
        )
      case 'SUSPENDED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-400 border border-amber-500/20">
            <AlertTriangle size={10} /> SUSPENDED
          </span>
        )
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-400 border border-blue-500/20">
            <Clock size={10} /> PENDING
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-400 border border-slate-500/20">
            {status}
          </span>
        )
    }
  }

  const filtered = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={24} className="text-amber-400" />
            <h1 className="text-2xl font-black text-white">Multi-Tenant Workspaces</h1>
          </div>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Platform Admin operations: Provision isolated workspace tenants, invite Tenant Administrators, and manage tenant lifecycle.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadTenants(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-white transition"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          {isPlatformAdmin && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
            >
              <Plus size={15} />
              Create Workspace
            </button>
          )}
        </div>
      </div>

      {/* Global alert / error */}
      {actionAlert && (
        <div
          className={`rounded-xl border p-4 text-xs font-medium flex items-center justify-between gap-2 ${
            actionAlert.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionAlert.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{actionAlert.text}</span>
          </div>
          <button onClick={() => setActionAlert(null)} className="text-slate-400 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
        <input
          className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          placeholder="Search workspace by name or slug..."
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-medium text-rose-300 flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-5 py-3.5">Workspace Name</th>
              <th className="px-5 py-3.5">Tenant Slug</th>
              <th className="px-5 py-3.5">Access URL</th>
              <th className="px-5 py-3.5">Plan</th>
              <th className="px-5 py-3.5">Quota & Users</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border-subtle)] text-slate-300">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={7} className="px-5 py-4 text-center text-slate-500 text-xs">
                    Loading workspace tenants from backend...
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-[var(--color-text-secondary)] text-xs">
                  No workspace tenants found. Click &ldquo;Create Workspace&rdquo; to provision your first tenant.
                </td>
              </tr>
            ) : (
              filtered.map((t) => {
                const accessUrl = t.accessUrl || `${window.location.origin}/${t.slug}`
                return (
                  <tr key={t.id} className="transition hover:bg-[var(--color-bg-surface-elevated)]">
                    <td className="px-5 py-4">
                      <div className="font-bold text-white">{t.name}</div>
                      <div className="text-[10px] text-slate-400">ID #{t.id} &bull; Created {t.createdAt}</div>
                    </td>
                    <td className="px-5 py-4 font-mono text-amber-300">{t.slug}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-blue-400">
                        <span className="truncate max-w-[170px]">{accessUrl}</span>
                        <button
                          onClick={() => copyToClipboard(accessUrl, t.slug)}
                          className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition"
                          title="Copy Access URL"
                          type="button"
                        >
                          {copiedSlug === t.slug ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        </button>
                        <a
                          href={accessUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition"
                          title="Open Workspace"
                        >
                          <ExternalLink size={13} />
                        </a>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-bold text-purple-300 border border-purple-500/20">
                        {t.subscriptionPlan}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="flex items-center gap-1 text-slate-300">
                          <Users size={12} className="text-blue-400" /> {t.maxUsers} Users
                        </span>
                        <span className="flex items-center gap-1 text-slate-300">
                          <HardDrive size={12} className="text-amber-400" /> {t.storageQuotaMB} MB
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4">{getStatusBadge(t.status)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {t.status === 'ACTIVE' && (
                          <button
                            onClick={() => {
                              setSelectedTenant(t)
                              setInviteEmail('')
                              setInviteMsg(null)
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-[11px] font-bold text-blue-300 hover:bg-blue-500/20 transition"
                          >
                            <UserPlus size={12} />
                            Invite Admin
                          </button>
                        )}

                        {isPlatformAdmin && t.status === 'ACTIVE' && (
                          <button
                            onClick={() => setDeactivatingTenant(t)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-400 hover:bg-rose-500/20 transition"
                            title="Deactivate Tenant"
                          >
                            <Trash2 size={12} />
                            Deactivate Tenant
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Workspace */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 shadow-2xl">
            <button
              onClick={() => {
                setIsCreateModalOpen(false)
                setCreatedTenantResult(null)
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <Building2 size={20} className="text-blue-400" />
              <h2 className="text-base font-bold text-white">Provision New Workspace Tenant</h2>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mb-4">
              Creates a dedicated tenant database context with configurable quotas and access URL.
            </p>

            {createMsg && (
              <div
                className={`mb-4 rounded-xl border p-3 text-xs font-medium ${
                  createMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                <p>{createMsg.text}</p>
                {createdTenantResult?.accessUrl && (
                  <div className="mt-2.5 flex items-center justify-between rounded-lg bg-emerald-950/60 border border-emerald-500/40 p-2 text-[11px] font-mono text-emerald-200">
                    <span className="truncate max-w-[280px]">{createdTenantResult.accessUrl}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdTenantResult.accessUrl!, 'modal-created')}
                      className="ml-2 flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-white underline"
                    >
                      {copiedSlug === 'modal-created' ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedSlug === 'modal-created' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="space-y-3 text-left">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Tenant Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Acme Corporation"
                  value={createForm.name}
                  onChange={(e) => {
                    const name = e.target.value
                    setCreateForm((prev) => ({ ...prev, name }))
                  }}
                  className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Tenant Slug <span className="text-[10px] text-slate-400 font-normal">(Optional - auto-generated from name if blank)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. acme-corp"
                  value={createForm.slug}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase() }))}
                  className="w-full font-mono rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] px-3 py-2 text-xs text-amber-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Subscription Plan</label>
                  <select
                    value={createForm.subscriptionPlan}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, subscriptionPlan: e.target.value }))}
                    className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="FREE">FREE</option>
                    <option value="STARTER">STARTER</option>
                    <option value="PROFESSIONAL">PROFESSIONAL</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Max Users</label>
                  <input
                    type="number"
                    min={1}
                    value={createForm.maxUsers}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, maxUsers: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Storage Quota (MB)</label>
                <input
                  type="number"
                  min={100}
                  value={createForm.storageQuotaMB}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, storageQuotaMB: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-xl border border-[var(--color-border-subtle)] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {createSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                  <span>Provision Tenant</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Invite Tenant Admin */}
      {selectedTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 shadow-2xl">
            <button
              onClick={() => setSelectedTenant(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <UserPlus size={20} className="text-blue-400" />
              <h2 className="text-base font-bold text-white">Invite Tenant Administrator</h2>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mb-4">
              Workspace: <span className="font-bold text-white">{selectedTenant.name}</span> (
              <span className="font-mono text-amber-300">{selectedTenant.slug}</span>)
            </p>

            {inviteMsg && (
              <div
                className={`mb-4 rounded-xl border p-3 text-xs font-medium ${
                  inviteMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {inviteMsg.text}
              </div>
            )}

            <form onSubmit={handleInviteAdmin} className="space-y-4 text-left">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Tenant Admin Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 text-slate-400" size={15} />
                  <input
                    required
                    type="email"
                    placeholder="admin@tenant-domain.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTenant(null)}
                  className="rounded-xl border border-[var(--color-border-subtle)] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {inviteSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
                  <span>Dispatch Invitation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Deactivate Tenant */}
      {deactivatingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-rose-500/30 bg-[var(--color-bg-surface)] p-6 shadow-2xl">
            <button
              onClick={() => setDeactivatingTenant(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <AlertTriangle size={20} />
              </div>
              <h2 className="text-base font-bold text-white">Deactivate this tenant?</h2>
            </div>

            <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-elevated)] p-3 text-xs space-y-1 mb-4">
              <p className="text-slate-300">
                <span className="font-semibold text-white">Tenant:</span> {deactivatingTenant.name}
              </p>
              <p className="text-slate-300">
                <span className="font-semibold text-white">Slug:</span>{' '}
                <span className="font-mono text-amber-300">{deactivatingTenant.slug}</span>
              </p>
            </div>

            <p className="text-xs text-[var(--color-text-secondary)] mb-6">
              Deactivating this tenant will prevent its users from accessing the workspace. All active user sessions
              and pending invitations will be revoked immediately.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeactivatingTenant(null)}
                disabled={deactivateSubmitting}
                className="rounded-xl border border-[var(--color-border-subtle)] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                disabled={deactivateSubmitting}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50 shadow-lg shadow-rose-600/30"
              >
                {deactivateSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                <span>Deactivate Tenant</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
