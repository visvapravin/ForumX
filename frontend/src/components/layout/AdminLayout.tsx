import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutGrid, Users, Shield, MessageSquare, Settings, LogOut, Zap, Building2 } from 'lucide-react'
import logo from '../../assets/logo.jpeg'
import { routePaths } from '../../routes/routePaths'
import { useAuthStore } from '../../store/authStore'
import { useLogout } from '../../hooks/useLogout'
import { tokenStorage } from '../../utils/tokenStorage'
import { ThemeToggle } from '../common/ThemeToggle'

const adminNavItems = [
  { label: 'Overview', path: routePaths.admin, icon: LayoutGrid },
  { label: 'Workspaces', path: routePaths.adminTenants, icon: Building2 },
  { label: 'Users', path: routePaths.adminUsers, icon: Users },
  { label: 'Moderators', path: routePaths.adminModerators, icon: Shield },
  { label: 'Tickets', path: routePaths.adminTickets, icon: MessageSquare },
  { label: 'Settings', path: routePaths.adminSettings, icon: Settings },
]

export const AdminLayout = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()
  const username = user?.username || 'admin_panel'
  const isPlatformAdmin =
    user?.roles?.some((r: string) => r.toUpperCase().includes('PLATFORM')) || username === 'platform_admin'
  const isTenantAdmin =
    user?.roles?.some((r: string) => r.toUpperCase().includes('TENANT_ADMIN'))
  const isModerator =
    user?.roles?.some((r: string) => r.toUpperCase().includes('MODERATOR'))

  const roleBadgeLabel = isPlatformAdmin
    ? 'PLATFORM ADMIN'
    : isTenantAdmin
      ? 'TENANT ADMIN'
      : isModerator
        ? 'MODERATOR'
        : (user?.roles?.[0]?.replace('ROLE_', '') || 'USER')

  const handleLogout = async () => {
    await logout()
    navigate(routePaths.login, { replace: true })
  }

  const navItems = adminNavItems.filter((item) => {
    if (!isPlatformAdmin) {
      if (item.path === routePaths.adminTenants || item.path === routePaths.adminSettings) {
        return false
      }
    }
    return true
  })

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans antialiased flex flex-col transition-colors duration-200">
      {/* ── Main Layout: Sidebar + Content ─────────────────────────────────── */}
      <div className="flex flex-1 min-h-screen">
        {/* Left Sidebar */}
        <aside className="w-[230px] shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] p-5 flex flex-col justify-between select-none transition-colors duration-200">
          <div>
            {/* Logo */}
            <div className="flex items-center gap-3 px-1 mb-8">
              <div className="flex size-[36px] items-center justify-center rounded-xl bg-[#2563eb] p-[3px] shadow-[0_4px_14px_rgba(37,99,235,0.4)]">
                <img alt="ForumX" className="size-full rounded-lg object-cover" src={logo} />
              </div>
              <span className="text-lg font-black tracking-tight text-[var(--text-primary)]">
                Admin Panel
              </span>
            </div>

            {/* Section Heading */}
            <p className="px-3 mb-3 text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">
              Administration
            </p>

            {/* Navigation Menu */}
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.path}
                    end={item.path === routePaths.admin}
                    to={item.path}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold transition duration-150',
                        isActive
                          ? 'border border-amber-500/40 bg-amber-500/10 text-amber-500 shadow-sm'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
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

          {/* Bottom Action: Logout */}
          <div className="pt-4 border-t border-[var(--border-color)]">
            <button
              className="flex items-center gap-2 text-xs font-extrabold text-[#ef4444] hover:text-red-400 transition"
              type="button"
              onClick={handleLogout}
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </aside>

        {/* Right Main Body */}
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-base)] transition-colors duration-200">
          {/* Top Bar Header */}
          <header className="h-[56px] border-b border-[var(--border-color)] bg-[var(--bg-navbar)] px-6 flex items-center justify-between shrink-0 select-none transition-colors duration-200">
            {/* Title / Status */}
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
              <Zap size={14} className="text-amber-400 fill-amber-400" />
              <span className="text-[var(--text-primary)] font-extrabold">ForumX Admin</span>
            </div>

            {/* Right Header Actions */}
            <div className="flex items-center gap-3">
              {/* Theme Toggle (Sun/Moon icon) */}
              <ThemeToggle />

              {/* Admin User Badge Pill */}
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold">
                <span className="text-amber-500 font-bold text-[13px]">⚙️ {username}</span>
                <span className="rounded-md bg-[#D97706] px-1.5 py-0.5 text-[9px] font-black text-black uppercase tracking-wider">
                  {roleBadgeLabel}
                </span>
              </div>
            </div>
          </header>

          {/* Page Content Body */}
          <main className="flex-1 p-8 overflow-y-auto min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
