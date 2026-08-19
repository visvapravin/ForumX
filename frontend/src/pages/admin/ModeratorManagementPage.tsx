import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Plus,
  UserPlus,
  X,
  Mail,
  Shield,
  RotateCw,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import { adminService, type ModeratorItem, type StaffInvitationItem } from '../../services/adminService'

export const ModeratorManagementPage = () => {
  const [activeTab, setActiveTab] = useState<'MODERATORS' | 'INVITATIONS'>('MODERATORS')

  // Moderators state
  const [moderators, setModerators] = useState<ModeratorItem[]>([])
  const [loadingMods, setLoadingMods] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Staff Invitations state
  const [invitations, setInvitations] = useState<StaffInvitationItem[]>([])
  const [loadingInvites, setLoadingInvites] = useState(false)
  const [invitationStatusFilter, setInvitationStatusFilter] = useState<string>('')
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null)
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Add Moderator Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [addEmail, setAddEmail] = useState('')
  const [addSending, setAddSending] = useState(false)
  const [addMsg, setAddMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadModerators = useCallback(async (force = false) => {
    setLoadingMods(true)
    const data = await adminService.getModerators(force)
    setModerators(data)
    setLoadingMods(false)
  }, [])

  const loadInvitations = useCallback(async (force = false) => {
    setLoadingInvites(true)
    const data = await adminService.listStaffInvitations(invitationStatusFilter || undefined, 0, 50, force)
    setInvitations(data)
    setLoadingInvites(false)
  }, [invitationStatusFilter])

  useEffect(() => {
    loadModerators()
  }, [loadModerators])

  useEffect(() => {
    if (activeTab === 'INVITATIONS') {
      loadInvitations()
    }
  }, [activeTab, loadInvitations])

  const filteredModerators = moderators.filter(
    (m) =>
      m.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleToggleModeratorStatus = async (userId: number, currentActive: boolean) => {
    setModerators((prev) =>
      prev.map((m) => (m.userId === userId ? { ...m, active: !currentActive } : m)),
    )
    if (currentActive) {
      await adminService.disableModerator(userId)
    } else {
      await adminService.enableModerator(userId)
    }
  }

  const handleResendInvitation = async (invitationId: number) => {
    setActionLoadingId(invitationId)
    setActionFeedback(null)
    const res = await adminService.resendStaffInvitation(invitationId)
    setActionLoadingId(null)
    if (res.success) {
      setActionFeedback({ type: 'success', text: res.message })
      loadInvitations(true)
    } else {
      setActionFeedback({ type: 'error', text: res.message })
    }
  }

  const handleRevokeInvitation = async (invitationId: number) => {
    setActionLoadingId(invitationId)
    setActionFeedback(null)
    const res = await adminService.revokeStaffInvitation(invitationId)
    setActionLoadingId(null)
    if (res.success) {
      setActionFeedback({ type: 'success', text: res.message })
      loadInvitations(true)
    } else {
      setActionFeedback({ type: 'error', text: res.message })
    }
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addEmail.trim()) return
    setAddSending(true)
    setAddMsg(null)

    const res = await adminService.inviteModeratorDetailed(addEmail.trim())
    setAddSending(false)

    if (res.success) {
      setAddMsg({ type: 'success', text: res.message })
      setAddEmail('')
      setTimeout(() => {
        setIsAddModalOpen(false)
        setAddMsg(null)
        loadModerators(true)
        loadInvitations(true)
      }, 1800)
    } else {
      setAddMsg({ type: 'error', text: res.message })
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Search/Add */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield size={24} className="text-[#a855f7]" />
            <h1 className="text-2xl font-black text-[var(--text-primary)]">Moderator Management</h1>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Manage tenant moderators, dispatch email invitations, and monitor resolution statistics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => (activeTab === 'MODERATORS' ? loadModerators(true) : loadInvitations(true))}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
          >
            <RefreshCw size={13} className={loadingMods || loadingInvites ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
          >
            <Plus size={16} />
            Invite Moderator
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border-color)]">
        <button
          onClick={() => setActiveTab('MODERATORS')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 ${
            activeTab === 'MODERATORS'
              ? 'border-blue-500 text-blue-500'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Active Moderators ({moderators.length})
        </button>
        <button
          onClick={() => setActiveTab('INVITATIONS')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 ${
            activeTab === 'INVITATIONS'
              ? 'border-blue-500 text-blue-500'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Pending Invitations ({invitations.length})
        </button>
      </div>

      {/* Action feedback banner */}
      {actionFeedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs font-medium flex items-center justify-between ${
            actionFeedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionFeedback.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
            <span>{actionFeedback.text}</span>
          </div>
          <button onClick={() => setActionFeedback(null)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Tab 1: Active Moderators */}
      {activeTab === 'MODERATORS' && (
        <div className="space-y-6">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search moderators by username or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] pl-9 pr-4 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Moderator Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loadingMods
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-6 animate-pulse shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-[var(--color-bg-surface-elevated)]" />
                      <div className="space-y-1">
                        <div className="h-4 w-24 rounded bg-[var(--color-bg-surface-elevated)]" />
                        <div className="h-3 w-32 rounded bg-[var(--color-bg-surface-elevated)]" />
                      </div>
                    </div>
                  </div>
                ))
              : filteredModerators.map((m) => (
                  <div
                    key={m.userId}
                    className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5 shadow-sm transition hover:border-purple-500/30"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-purple-500/20 text-purple-500 font-black text-sm border border-purple-500/30">
                          {m.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{m.username}</h3>
                          <p className="text-[11px] text-[var(--text-secondary)]">{m.email}</p>
                        </div>
                      </div>

                      {m.isOnline ? (
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-muted)]">
                          <span className="size-1.5 rounded-full bg-[var(--text-muted)]" /> Offline
                        </span>
                      )}
                    </div>

                    {/* 3 Metric Cards */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-hover)] p-3 text-center">
                        <p className="text-xl font-black text-emerald-500">{m.resolvedTickets}</p>
                        <p className="text-[10px] font-bold text-[var(--text-muted)]">Resolved</p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-hover)] p-3 text-center">
                        <p className="text-xl font-black text-amber-500">{m.openTickets}</p>
                        <p className="text-[10px] font-bold text-[var(--text-muted)]">Open</p>
                      </div>
                      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-hover)] p-3 text-center">
                        <p className="text-xl font-black text-purple-500">{m.rating}%</p>
                        <p className="text-[10px] font-bold text-[var(--text-muted)]">Rating</p>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-4 text-xs">
                      <span className="text-[11px] text-[var(--text-muted)]">Joined {m.createdAt}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleModeratorStatus(m.userId, m.active)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          m.active
                            ? 'border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20'
                            : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                        }`}
                      >
                        {m.active ? (
                          <>
                            <ToggleRight size={14} /> Disable
                          </>
                        ) : (
                          <>
                            <ToggleLeft size={14} /> Enable
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
          </div>

          {/* Performance Table */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 border-b border-[var(--border-color)] bg-[var(--bg-hover)] font-bold text-xs text-[var(--text-primary)]">
              Moderator Roster & Performance Overview
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-hover)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="px-6 py-3.5">Moderator</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Resolved</th>
                  <th className="px-6 py-3.5">Open Tickets</th>
                  <th className="px-6 py-3.5">Rating</th>
                  <th className="px-6 py-3.5 text-right">Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filteredModerators.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-[var(--text-muted)] font-medium">
                      No moderators found for this tenant workspace.
                    </td>
                  </tr>
                ) : (
                  filteredModerators.map((m) => (
                    <tr key={m.userId} className="transition hover:bg-[var(--bg-hover)]">
                      <td className="px-6 py-4">
                        <div className="font-bold text-[var(--text-primary)]">{m.username}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">{m.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {m.isOnline ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-500">
                            <span className="size-1.5 rounded-full bg-emerald-500" /> Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-[var(--text-muted)]">
                            <span className="size-1.5 rounded-full bg-[var(--text-muted)]" /> Offline
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-bold text-emerald-500">{m.resolvedTickets}</td>
                      <td className="px-6 py-4 font-bold text-amber-500">{m.openTickets}</td>
                      <td className="px-6 py-4 font-bold text-purple-500">{m.rating}%</td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            m.active
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                          }`}
                        >
                          {m.active ? 'ENABLED' : 'DISABLED'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Pending Invitations */}
      {activeTab === 'INVITATIONS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)] font-semibold">Filter Status:</span>
              <select
                value={invitationStatusFilter}
                onChange={(e) => setInvitationStatusFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-blue-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-color)] bg-[var(--bg-hover)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-6 py-3.5">Invited Email</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Invited By</th>
                  <th className="px-6 py-3.5">Dispatched</th>
                  <th className="px-6 py-3.5">Expires</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-[var(--text-primary)]">
                {loadingInvites ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={6} className="px-6 py-4 text-center text-[var(--text-muted)] text-xs font-medium">
                        Loading invitations...
                      </td>
                    </tr>
                  ))
                ) : invitations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-[var(--text-muted)] text-xs font-medium">
                      No moderator invitations found for this workspace. Click &ldquo;Invite Moderator&rdquo; to send one.
                    </td>
                  </tr>
                ) : (
                  invitations.map((inv) => (
                    <tr key={inv.id} className="transition hover:bg-[var(--bg-hover)]">
                      <td className="px-6 py-4 font-bold text-[var(--text-primary)]">{inv.email}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${
                            inv.status === 'ACCEPTED'
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              : inv.status === 'PENDING'
                              ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[var(--text-muted)]">{inv.invitedByUsername || 'Tenant Admin'}</td>
                      <td className="px-6 py-4 text-[var(--text-muted)]">{inv.createdAt}</td>
                      <td className="px-6 py-4 text-[var(--text-muted)]">{inv.expiresAt}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {(inv.status === 'PENDING' || inv.status === 'EXPIRED') && (
                            <button
                              type="button"
                              disabled={actionLoadingId === inv.id}
                              onClick={() => handleResendInvitation(inv.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] font-bold text-blue-500 hover:bg-blue-500/20 disabled:opacity-50"
                            >
                              <RotateCw size={12} className={actionLoadingId === inv.id ? 'animate-spin' : ''} />
                              Resend
                            </button>
                          )}
                          {inv.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={actionLoadingId === inv.id}
                              onClick={() => handleRevokeInvitation(inv.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500/20 disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              Revoke
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Moderator Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <div className="flex items-center gap-2">
                <UserPlus size={20} className="text-blue-500" />
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">Invite Moderator</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="flex size-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-hover)] transition"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] font-medium">
              Dispatches an invitation link to the candidate with the MODERATOR role under this tenant workspace.
            </p>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs text-left">
              <div>
                <label className="block font-bold text-[var(--text-secondary)] mb-1">Moderator Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 text-[var(--text-muted)]" size={15} />
                  <input
                    type="email"
                    required
                    placeholder="moderator@example.com"
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] pl-9 pr-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {addMsg && (
                <div
                  className={`rounded-xl p-3 text-xs font-bold flex items-center gap-2 ${
                    addMsg.type === 'success'
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-500'
                      : 'bg-rose-500/10 border border-rose-500/30 text-rose-500'
                  }`}
                >
                  {addMsg.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                  <span>{addMsg.text}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-4">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSending}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-lg hover:bg-blue-500 disabled:opacity-50"
                >
                  {addSending ? <Loader2 size={13} className="animate-spin" /> : <Mail size={13} />}
                  <span>Dispatch Invitation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
