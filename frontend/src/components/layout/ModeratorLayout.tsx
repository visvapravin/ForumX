import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutGrid, Clock, MessageSquare, Check, LogOut } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { useTenantSlug } from '../../hooks/useTenantSlug'
import { useAuthStore } from '../../store/authStore'
import { useLogout } from '../../hooks/useLogout'
import { ThemeToggle } from '../common/ThemeToggle'

export const ModeratorLayout = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const tenantSlug = useTenantSlug()
  const user = useAuthStore((state) => state.user)
  const username = user?.username || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'moderator'

  const navItems = [
    { label: 'Dashboard', path: tenantSlug ? routePaths.tenant.moderator(tenantSlug) : routePaths.moderator, icon: LayoutGrid },
    { label: 'Waiting Customers', path: tenantSlug ? routePaths.tenant.moderatorWaiting(tenantSlug) : routePaths.moderatorWaiting, icon: Clock },
    { label: 'Open Conversations', path: tenantSlug ? routePaths.tenant.moderatorOpen(tenantSlug) : routePaths.moderatorOpen, icon: MessageSquare },
    { label: 'Closed Conversations', path: tenantSlug ? routePaths.tenant.moderatorClosed(tenantSlug) : routePaths.moderatorClosed, icon: Check },
  ]

  const handleLogout = async () => {
    await logout()
    navigate(tenantSlug ? routePaths.tenant.login(tenantSlug) : routePaths.login, { replace: true })
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-base)] text-[var(--text-secondary)] font-sans antialiased transition-colors duration-200">
      {/* ── Left Sidebar ─────────────────────────────────────────────────── */}
      <aside className="w-[240px] shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] p-4 flex flex-col justify-between select-none transition-colors duration-200">
        <div>
          {/* Logo Header */}
          <div className="flex items-center gap-2.5 px-2 py-1 mb-8">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-md">
              <svg className="size-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect height="12" rx="2" width="16" x="4" y="8" />
                <path d="M12 2v6M9 12h.01M15 12h.01M10 16h4" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-base font-bold text-[var(--text-primary)] tracking-tight">
              Moderator <span className="text-[#8b5cf6]">Console</span>
            </span>
          </div>

          <p className="px-3 mb-3 text-[10px] font-extrabold uppercase tracking-widest text-[var(--text-muted)]">
            Support Operations
          </p>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.label}
                  end={item.path === (tenantSlug ? routePaths.tenant.moderator(tenantSlug) : routePaths.moderator)}
                  to={item.path}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition',
                      isActive
                        ? 'bg-[var(--bg-hover)] text-[var(--text-primary)] font-bold'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)]',
                    ].join(' ')
                  }
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* User Info & Logout */}
        <div className="pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="size-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {username.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-[var(--text-primary)] truncate">{username}</p>
                <p className="text-[10px] text-[var(--text-muted)] font-medium">Moderator</p>
              </div>
            </div>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-hover)] transition"
              title="Logout"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}
