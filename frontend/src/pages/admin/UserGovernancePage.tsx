import { useState, useEffect, useCallback } from 'react'
import { Search, Plus, X, UserPlus } from 'lucide-react'
import { adminService, type AdminUserItem } from '../../services/adminService'

export const UserGovernancePage = () => {
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSending, setInviteSending] = useState(false)
  const [inviteMsg, setInviteMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    const data = await adminService.getUsers(searchQuery)
    setUsers(data)
    setLoading(false)
  }, [searchQuery])

  useEffect(() => {
    if (!searchQuery) {
      loadUsers()
      return
    }
    const timer = setTimeout(() => {
      loadUsers()
    }, 300)
    return () => clearTimeout(timer)
  }, [loadUsers, searchQuery])

  const handleToggleBan = async (userId: number, currentActive: boolean) => {
    // Optimistic toggle
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, active: !currentActive } : u)),
    )
    if (currentActive) {
      await adminService.disableModerator(userId)
    } else {
      await adminService.enableModerator(userId)
    }
  }

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setInviteSending(true)
    setInviteMsg(null)

    const res = await adminService.inviteModeratorDetailed(inviteEmail.trim())
    setInviteSending(false)

    if (res.success) {
      setInviteMsg({ type: 'success', text: res.message })
      setInviteEmail('')
      setTimeout(() => {
        setIsInviteModalOpen(false)
        setInviteMsg(null)
      }, 1500)
    } else {
      setInviteMsg({ type: 'error', text: res.message })
    }
  }

  const getRoleBadge = (role: AdminUserItem['role']) => {
    if (role === 'ADMIN') {
      return <span className="rounded-md bg-[#78350F]/40 border border-[#B45309]/50 px-2 py-0.5 text-[10px] font-extrabold text-[#F59E0B] uppercase">ADMIN</span>
    }
    if (role === 'MOD') {
      return <span className="rounded-md bg-[#581C87]/40 border border-[#7E22CE]/50 px-2 py-0.5 text-[10px] font-extrabold text-[#C084FC] uppercase">MOD</span>
    }
    return <span className="rounded-md bg-[var(--bg-hover)] border border-[var(--border-color)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--text-secondary)] uppercase">USER</span>
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Search/Invite */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">User Management</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">View and manage all registered users on the platform.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Box */}
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 size-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] pl-9 pr-4 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#7C3AED] focus:outline-none shadow-sm"
            />
          </div>

          {/* Invite User Button */}
          <button
            type="button"
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-[#6D28D9]"
          >
            <Plus size={16} />
            Invite User
          </button>
        </div>
      </div>

      {/* Users Table Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-hover)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4">Questions</th>
                <th className="px-6 py-4">Answers</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-medium">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 w-32 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-40 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-12 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-20 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-8 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-8 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4 text-right"><div className="h-6 w-20 rounded bg-[var(--bg-hover)] ml-auto" /></td>
                  </tr>
                ))
              ) : users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id} className="transition hover:bg-[var(--bg-hover)]">
                    {/* User */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#581C87]/60 text-purple-200 font-extrabold text-xs">
                          {u.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-[var(--text-primary)]">{u.username}</span>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{u.email}</td>

                    {/* Role */}
                    <td className="px-6 py-4">{getRoleBadge(u.role)}</td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      {u.active ? (
                        <span className="flex items-center gap-1.5 font-bold text-[#22C55E]">
                          <span className="size-1.5 rounded-full bg-[#22C55E]" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 font-bold text-[#EF4444]">
                          <span className="size-1.5 rounded-full bg-[#EF4444]" /> Banned
                        </span>
                      )}
                    </td>

                    {/* Joined */}
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{u.createdAt}</td>

                    {/* Questions */}
                    <td className="px-6 py-4 text-[var(--text-primary)] font-semibold">{u.questionCount}</td>

                    {/* Answers */}
                    <td className="px-6 py-4 text-[var(--text-primary)] font-semibold">{u.answerCount}</td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-hover)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--border-color)]"
                        >
                          Edit
                        </button>
                        {u.active ? (
                          <button
                            type="button"
                            onClick={() => handleToggleBan(u.id, u.active)}
                            className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-1 text-[11px] font-bold text-[#EF4444] transition hover:bg-[#EF4444]/20"
                          >
                            Ban
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleBan(u.id, u.active)}
                            className="rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1 text-[11px] font-bold text-[#22C55E] transition hover:bg-[#22C55E]/20"
                          >
                            Unban
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[var(--text-muted)]">
                    No users found matching query &quot;{searchQuery}&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite User Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
              <div className="flex items-center gap-2">
                <UserPlus size={20} className="text-[#7C3AED]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">Invite New User / Staff</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsInviteModalOpen(false)}
                className="flex size-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--text-primary)] mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>

              {inviteMsg && (
                <div
                  className={`rounded-xl p-3 text-xs font-bold ${
                    inviteMsg.type === 'success'
                      ? 'bg-[#22C55E]/10 border border-[#22C55E]/40 text-[#22C55E]'
                      : 'bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444]'
                  }`}
                >
                  {inviteMsg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-4">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteSending}
                  className="rounded-xl bg-[#7C3AED] px-5 py-2 text-xs font-bold text-white shadow-lg hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  {inviteSending ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
