import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutGrid, Users, Shield, MessageSquare, Settings, LogOut, Zap, Building2 } from 'lucide-react'
import logo from '../../assets/logo.jpeg'
import { routePaths } from '../../routes/routePaths'
import { useTenantSlug } from '../../hooks/useTenantSlug'
import { useAuthStore } from '../../store/authStore'
import { useLogout } from '../../hooks/useLogout'
import { tokenStorage } from '../../utils/tokenStorage'
import { ThemeToggle } from '../common/ThemeToggle'

export const AdminLayout = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const tenantSlug = useTenantSlug()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()
  const username = user?.username || 'admin_panel'

  const roles = user?.roles ?? []
  const isPlatformAdmin = roles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const isTenantAdmin = !isPlatformAdmin && roles.some((r: string) =>
    r.toUpperCase().includes('TENANT_ADMIN') ||
    r.toUpperCase() === 'ADMIN' ||
    r.toUpperCase() === 'ROLE_ADMIN'
  )
  const isModerator = roles.some((r: string) => r.toUpperCase().includes('MODERATOR'))

  const roleBadgeLabel = isPlatformAdmin
    ? 'PLATFORM ADMIN'
    : isTenantAdmin
      ? 'TENANT ADMIN'
      : isModerator
        ? 'MODERATOR'
        : (user?.roles?.[0]?.replace('ROLE_', '') || 'USER')

  const handleLogout = async () => {
    await logout()
    if (isPlatformAdmin) {
      navigate(routePaths.platform.login, { replace: true })
    } else {
      navigate(tenantSlug ? routePaths.tenant.login(tenantSlug) : routePaths.login, { replace: true })
    }
  }

  // Select nav items strictly based on role
  const platformAdminNavItems = [
    { label: 'Overview',          path: routePaths.platform.dashboard, icon: LayoutGrid },
    { label: 'Workspaces',        path: routePaths.platform.tenants,   icon: Building2  },
    { label: 'Platform Settings', path: routePaths.platform.settings,  icon: Settings   },
  ]

  const tenantAdminNavItems = [
    { label: 'Overview',   path: tenantSlug ? routePaths.tenant.admin(tenantSlug) : routePaths.admin,                     icon: LayoutGrid  },
    { label: 'Users',      path: tenantSlug ? routePaths.tenant.adminUsers(tenantSlug) : routePaths.adminUsers,           icon: Users       },
    { label: 'Moderators', path: tenantSlug ? routePaths.tenant.adminModerators(tenantSlug) : routePaths.adminModerators, icon: Shield      },
    { label: 'Tickets',    path: tenantSlug ? routePaths.tenant.adminTickets(tenantSlug) : routePaths.adminTickets,       icon: MessageSquare },
    { label: 'Settings',   path: tenantSlug ? routePaths.tenant.adminSettings(tenantSlug) : routePaths.adminSettings,    icon: Settings    },
  ]

  const navItems = isPlatformAdmin ? platformAdminNavItems : tenantAdminNavItems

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
                    end={item.path === routePaths.platform.dashboard || item.path === (tenantSlug ? routePaths.tenant.admin(tenantSlug) : routePaths.admin)}
                    to={item.path}
                    className={({ isActive }) =>
                      [
                        'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold transition duration-150',
                        isActive
                          ? 'bg-[#2563eb] text-white shadow-md shadow-[#2563eb]/20'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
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

          {/* User Profile & Logout Bottom Card */}
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between p-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="size-7 rounded-xl bg-[#2563eb] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                  {username.charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-black text-[var(--text-primary)] truncate">{username}</p>
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#2563eb]">
                    <Zap className="size-2.5" />
                    {roleBadgeLabel}
                  </span>
                </div>
              </div>
              <ThemeToggle />
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-hover)] transition"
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
    </div>
  )
}
