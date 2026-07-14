import { NavLink, Outlet } from 'react-router-dom'
import { Bell, LayoutDashboard, MessageSquareText, Shield, User } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { useThemeStore } from '../../store/themeStore'

const navigationItems = [
  { label: 'Dashboard', path: routePaths.dashboard, icon: LayoutDashboard },
  { label: 'Questions', path: routePaths.questions, icon: MessageSquareText },
  { label: 'Notifications', path: routePaths.notifications, icon: Bell },
  { label: 'Profile', path: routePaths.profile, icon: User },
  { label: 'Admin', path: routePaths.admin, icon: Shield },
]

export const AppLayout = () => {
  const theme = useThemeStore((state) => state.theme)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950" data-theme={theme}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div>
            <p className="text-sm font-semibold text-cyan-700">ForumX</p>
            <h1 className="text-xl font-semibold">Community Support Console</h1>
          </div>
          <nav className="flex flex-wrap gap-2" aria-label="Primary navigation">
            {navigationItems.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    [
                      'inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition',
                      isActive
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
                    ].join(' ')
                  }
                >
                  <Icon aria-hidden="true" size={16} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
