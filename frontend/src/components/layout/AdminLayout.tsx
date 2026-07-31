import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Crown, LayoutDashboard, Users, Building2, ShieldAlert, Cpu, ArrowLeft, LogOut, Code2, Server } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { useAuthStore } from '../../store/authStore'
import { useLogout } from '../../hooks/useLogout'
import { DevPersonasModal } from '../common/DevPersonasModal'

const adminNavItems = [
  { label: 'Overview', path: routePaths.admin, icon: LayoutDashboard },
  { label: 'User Governance', path: routePaths.adminUsers, icon: Users },
  { label: 'Tenant Workspaces', path: routePaths.adminTenants, icon: Building2 },
  { label: 'Content Moderation', path: routePaths.adminContent, icon: ShieldAlert },
  { label: 'System Infrastructure', path: routePaths.adminSystem, icon: Cpu },
]

export const AdminLayout = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const user = useAuthStore((state) => state.user)
  const [isPersonasOpen, setIsPersonasOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate(routePaths.login, { replace: true })
  }

  const username = user?.username || 'Shreyas1331'

  return (
    <div className="min-h-screen bg-[#070b14] text-[#e2e8f0] font-sans antialiased">
      {/* ── Top Header ─────────────────────────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-40 h-[56px] border-b border-[#2a1b4e] bg-[#0d091e] px-4 flex items-center justify-between shadow-lg">
        {/* Left: Crown + Title + System Badge */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#eab308] to-[#ca8a04] text-black shadow-[0_0_15px_rgba(234,179,8,0.4)]">
              <Crown size={20} className="fill-black/30" />
            </div>
            <span className="text-lg font-black tracking-tight text-white">
              ForumX <span className="text-[#eab308]">Admin Portal</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
            <Server size={12} />
            Spring Security &amp; Multitenancy Active
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Customer View */}
          <button
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#2e2348] bg-[#140e28] px-3 py-1.5 text-xs font-semibold text-[#94a3b8] transition hover:border-amber-500 hover:text-white"
            type="button"
            onClick={() => navigate(routePaths.dashboard)}
          >
            <ArrowLeft size={14} />
            Customer View
          </button>

          {/* Dev Personas */}
          <button
            className="flex items-center gap-1.5 rounded-lg border border-[#4a2e05] bg-[#231703] px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-500 hover:text-white"
            type="button"
            onClick={() => setIsPersonasOpen(true)}
          >
            <Code2 size={14} />
            &lt;&gt; Dev Personas
          </button>

          {/* User Badge */}
          <div className="flex items-center gap-2 rounded-full border border-[#4a2e05] bg-[#1c1202] py-1 pl-3 pr-1.5">
            <span className="text-xs font-bold text-white">{username}</span>
            <span className="rounded-full bg-[#eab308] px-2 py-0.5 text-[10px] font-black tracking-wider uppercase text-black">
              ADMIN
            </span>
          </div>

          {/* Logout */}
          <button
            aria-label="Log Out"
            className="flex size-8 items-center justify-center rounded-lg border border-[#2e2348] text-slate-400 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition"
            type="button"
            onClick={handleLogout}
          >
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {/* ── Main Layout (Sidebar + Content) ────────────────────────────── */}
      <div className="pt-[56px] flex min-h-screen">
        {/* Left Sidebar */}
        <aside className="w-[230px] shrink-0 border-r border-[#2a1b4e] bg-[#0d091e] p-4 flex flex-col justify-between">
          <div>
            <p className="px-3 mb-3 text-[10px] font-extrabold uppercase tracking-widest text-[#7c64a4]">
              Platform Control
            </p>

            <nav className="space-y-1">
              {adminNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.path}
                    end={item.path === routePaths.admin}
                    to={item.path}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition',
                        isActive
                          ? 'border border-amber-500/40 bg-[#251b3d] text-amber-300 shadow-md'
                          : 'text-[#a49bb5] hover:bg-[#18112c] hover:text-white',
                      ].join(' ')
                    }
                  >
                    <Icon size={16} />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
          </div>

          <div className="rounded-xl border border-[#2a1b4e] bg-[#140e28] p-3 text-[11px] text-[#94a3b8]">
            <p className="font-bold text-amber-400">System Health: 99.9%</p>
            <p className="mt-0.5">PostgreSQL / Flyway V14 Active</p>
          </div>
        </aside>

        {/* Page Content */}
        <main className="flex-1 bg-[#060912] p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {/* Dev Personas Switcher Modal */}
      <DevPersonasModal isOpen={isPersonasOpen} onClose={() => setIsPersonasOpen(false)} />
    </div>
  )
}
