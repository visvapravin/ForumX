import { useState } from 'react'
import { Users, Search, Shield, Crown, Lock, Unlock, Plus, UserPlus, X, Check } from 'lucide-react'

type ManagedUser = {
  id: number
  username: string
  email: string
  displayName: string
  roles: Array<'USER' | 'MODERATOR' | 'ADMIN'>
  status: 'ACTIVE' | 'LOCKED' | 'SUSPENDED'
  createdAt: string
}

const mockManagedUsers: ManagedUser[] = [
  {
    id: 1,
    username: 'shreyas13_mod',
    email: 'shreyas13@gmail.com',
    displayName: 'Shreyas (Moderator)',
    roles: ['MODERATOR', 'USER'],
    status: 'ACTIVE',
    createdAt: '2026-07-27',
  },
  {
    id: 2,
    username: 'shreyas1331_admin',
    email: 'Shreyas1331@gmail.com',
    displayName: 'Shreyas (Admin)',
    roles: ['ADMIN', 'MODERATOR', 'USER'],
    status: 'ACTIVE',
    createdAt: '2026-07-27',
  },
  {
    id: 3,
    username: 'visvapravin',
    email: 'visvapravin@example.com',
    displayName: 'Visva Pravin',
    roles: ['USER'],
    status: 'ACTIVE',
    createdAt: '2026-07-26',
  },
  {
    id: 4,
    username: 'alex_dev',
    email: 'alex.dev@example.com',
    displayName: 'Alex Morgan',
    roles: ['USER'],
    status: 'ACTIVE',
    createdAt: '2026-07-25',
  },
]

export const UserGovernancePage = () => {
  const [users, setUsers] = useState<ManagedUser[]>(mockManagedUsers)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'ALL' | 'MODERATOR' | 'USER' | 'ADMIN'>('ALL')

  // Create Moderator Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newDisplayName, setNewDisplayName] = useState('')

  const handleToggleRole = (userId: number, targetRole: 'USER' | 'MODERATOR' | 'ADMIN') => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const hasRole = u.roles.includes(targetRole)
          const newRoles = hasRole
            ? u.roles.filter((r) => r !== targetRole)
            : [...u.roles, targetRole]
          return { ...u, roles: newRoles.length > 0 ? newRoles : ['USER'] }
        }
        return u
      })
    )
  }

  const handleToggleStatus = (userId: number) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          return {
            ...u,
            status: u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE',
          }
        }
        return u
      })
    )
  }

  const handleCreateModerator = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEmail.trim() || !newUsername.trim()) return

    const newUser: ManagedUser = {
      id: Date.now(),
      username: newUsername.trim(),
      email: newEmail.trim().toLowerCase(),
      displayName: newDisplayName.trim() || newUsername.trim(),
      roles: ['MODERATOR', 'USER'],
      status: 'ACTIVE',
      createdAt: 'Just now',
    }

    setUsers([newUser, ...users])
    setNewEmail('')
    setNewUsername('')
    setNewDisplayName('')
    setIsModalOpen(false)
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.displayName.toLowerCase().includes(searchTerm.toLowerCase())

    if (!matchesSearch) return false

    if (activeTab === 'MODERATOR') return u.roles.includes('MODERATOR')
    if (activeTab === 'ADMIN') return u.roles.includes('ADMIN')
    if (activeTab === 'USER') return u.roles.includes('USER') && !u.roles.includes('MODERATOR') && !u.roles.includes('ADMIN')
    return true
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users size={22} className="text-amber-400" />
            <h1 className="text-2xl font-black text-white">User &amp; Moderator Governance</h1>
          </div>
          <p className="mt-1 text-xs text-[#a49bb5]">
            Manage user accounts, assign USER / MODERATOR / ADMIN roles, create new moderators, and toggle account locks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-purple-500"
            type="button"
            onClick={() => setIsModalOpen(true)}
          >
            <UserPlus size={15} />
            Create Moderator Account
          </button>
        </div>
      </div>

      {/* ── Filter Tabs & Search Bar ────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#2a1b4e] pb-3">
        {/* Tabs */}
        <div className="flex items-center gap-2">
          <button
            className={[
              'rounded-lg px-3 py-1.5 text-xs font-bold transition',
              activeTab === 'ALL'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-[#a49bb5] hover:bg-[#140e28] hover:text-white',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('ALL')}
          >
            All Accounts ({users.length})
          </button>

          <button
            className={[
              'rounded-lg px-3 py-1.5 text-xs font-bold transition',
              activeTab === 'MODERATOR'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-[#a49bb5] hover:bg-[#140e28] hover:text-white',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('MODERATOR')}
          >
            🛡️ Moderators ({users.filter((u) => u.roles.includes('MODERATOR')).length})
          </button>

          <button
            className={[
              'rounded-lg px-3 py-1.5 text-xs font-bold transition',
              activeTab === 'USER'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-[#a49bb5] hover:bg-[#140e28] hover:text-white',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('USER')}
          >
            👤 Regular Users ({users.filter((u) => u.roles.includes('USER') && !u.roles.includes('MODERATOR') && !u.roles.includes('ADMIN')).length})
          </button>

          <button
            className={[
              'rounded-lg px-3 py-1.5 text-xs font-bold transition',
              activeTab === 'ADMIN'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-[#a49bb5] hover:bg-[#140e28] hover:text-white',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('ADMIN')}
          >
            👑 Admins ({users.filter((u) => u.roles.includes('ADMIN')).length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
          <input
            className="rounded-xl border border-[#2a1b4e] bg-[#0d091e] pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            placeholder="Search accounts..."
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* ── Users Table ─────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-[#2a1b4e] bg-[#0d091e] shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#2a1b4e] bg-[#140e28] text-[11px] font-extrabold uppercase tracking-wider text-[#7c64a4]">
            <tr>
              <th className="px-5 py-3.5">User Identity</th>
              <th className="px-5 py-3.5">Email</th>
              <th className="px-5 py-3.5">Assigned Roles (Click to Toggle)</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a1b4e] text-slate-300">
            {filteredUsers.map((u) => {
              const isMod = u.roles.includes('MODERATOR')
              const isAdmin = u.roles.includes('ADMIN')
              const isUser = u.roles.includes('USER')

              return (
                <tr key={u.id} className="transition hover:bg-[#150f2e]">
                  <td className="px-5 py-4">
                    <div className="font-bold text-white">{u.displayName}</div>
                    <div className="text-[11px] font-mono text-slate-400">@{u.username}</div>
                  </td>
                  <td className="px-5 py-4 font-mono text-amber-300">{u.email}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      {/* USER Badge */}
                      <button
                        className={[
                          'rounded-md px-2.5 py-1 text-[10px] font-black transition',
                          isUser
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                            : 'bg-slate-800/40 text-slate-500 border border-slate-700/40 hover:text-slate-300',
                        ].join(' ')}
                        type="button"
                        onClick={() => handleToggleRole(u.id, 'USER')}
                      >
                        USER
                      </button>

                      {/* MODERATOR Badge */}
                      <button
                        className={[
                          'rounded-md px-2.5 py-1 text-[10px] font-black transition',
                          isMod
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
                            : 'bg-slate-800/40 text-slate-500 border border-slate-700/40 hover:text-slate-300',
                        ].join(' ')}
                        type="button"
                        onClick={() => handleToggleRole(u.id, 'MODERATOR')}
                      >
                        🛡️ MODERATOR
                      </button>

                      {/* ADMIN Badge */}
                      <button
                        className={[
                          'rounded-md px-2.5 py-1 text-[10px] font-black transition',
                          isAdmin
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_10px_rgba(234,179,8,0.3)]'
                            : 'bg-slate-800/40 text-slate-500 border border-slate-700/40 hover:text-slate-300',
                        ].join(' ')}
                        type="button"
                        onClick={() => handleToggleRole(u.id, 'ADMIN')}
                      >
                        👑 ADMIN
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={[
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                        u.status === 'ACTIVE'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20',
                      ].join(' ')}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      className={[
                        'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition',
                        u.status === 'ACTIVE'
                          ? 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                          : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20',
                      ].join(' ')}
                      type="button"
                      onClick={() => handleToggleStatus(u.id)}
                    >
                      {u.status === 'ACTIVE' ? <Lock size={12} /> : <Unlock size={12} />}
                      {u.status === 'ACTIVE' ? 'Lock Account' : 'Unlock Account'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ── Create Moderator Modal ───────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#2a1b4e] bg-[#0d091e] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#2a1b4e] pb-3">
              <div className="flex items-center gap-2">
                <Shield size={20} className="text-purple-400" />
                <h2 className="text-base font-bold text-white">Create New Moderator Account</h2>
              </div>
              <button
                className="flex size-7 items-center justify-center rounded-full text-slate-400 hover:bg-[#1a102c]"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="space-y-4 text-xs" onSubmit={handleCreateModerator}>
              <div>
                <label className="block font-bold text-slate-200 mb-1">Email Address</label>
                <input
                  className="w-full rounded-xl border border-[#2a1b4e] bg-[#070412] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  placeholder="moderator@forumx.com"
                  required
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-200 mb-1">Username</label>
                <input
                  className="w-full rounded-xl border border-[#2a1b4e] bg-[#070412] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  placeholder="mod_username"
                  required
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-200 mb-1">Display Name</label>
                <input
                  className="w-full rounded-xl border border-[#2a1b4e] bg-[#070412] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                  placeholder="John Doe (Moderator)"
                  type="text"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#2a1b4e] pt-4">
                <button
                  className="rounded-xl border border-[#2a1b4e] px-4 py-2 text-xs font-bold text-slate-400 hover:bg-[#140e28]"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white shadow-lg hover:bg-purple-500"
                  type="submit"
                >
                  Create Moderator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
