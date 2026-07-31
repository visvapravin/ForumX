import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutGrid, Clock, MessageSquare, Check, LogOut } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { useAuthStore } from '../../store/authStore'
import { useLogout } from '../../hooks/useLogout'
import { ThemeToggle } from '../common/ThemeToggle'

const navItems = [
  { label: 'Dashboard', path: routePaths.moderator, icon: LayoutGrid },
  { label: 'Waiting Customers', path: routePaths.moderatorWaiting, icon: Clock },
  { label: 'Open Conversations', path: routePaths.moderatorOpen, icon: MessageSquare },
  { label: 'Closed Conversations', path: routePaths.moderatorClosed, icon: Check },
]

export const ModeratorLayout = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const user = useAuthStore((state) => state.user)
  const username = user?.username || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'moderator_a'

  const handleLogout = async () => {
    await logout()
    navigate(routePaths.login, { replace: true })
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-base)] text-[var(--text-secondary)] font-sans antialiased transition-colors duration-200">
      {/* ── Left Sidebar ─────────────────────────────────────────────────── */}
      <aside className="w-[240px] shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] p-4 flex flex-col justify-between select-none transition-colors duration-200">
        <div>
          {/* Logo Header */}
          <div className="flex items-center gap-2.5 px-2 py-1 mb-8">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#2563eb] text-white shadow-md">
              {/* Bot / Head Logo Icon */}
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
                  key={item.path}
                  end={item.path === routePaths.moderator}
                  to={item.path}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition',
                      isActive
                        ? 'bg-[#2563eb]/10 text-[#2563eb] font-bold shadow-sm dark:bg-[#171d33] dark:text-[#a78bfa]'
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

        {/* Sidebar Footer: Logout Button */}
        <div className="border-t border-[var(--border-color)] pt-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#ef4444] transition hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut size={16} />
            <span>Logout Console</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col overflow-hidden bg-[var(--bg-base)] transition-colors duration-200">
        {/* Top Navbar */}
        <header className="h-[56px] border-b border-[var(--border-color)] bg-[var(--bg-navbar)] px-6 flex items-center justify-end gap-3 transition-colors duration-200">
          <ThemeToggle />

          <div className="flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] py-1 pl-3 pr-1.5 shadow-sm">
            <span className="size-2 rounded-full bg-[#10b981]" />
            <span className="text-xs font-medium text-[var(--text-primary)]">{username}</span>
            <span className="rounded-full bg-[#7c3aed] px-2 py-0.5 text-[9px] font-black tracking-wider uppercase text-white">
              MODERATOR
            </span>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
