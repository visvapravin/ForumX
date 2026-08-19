import { NavLink } from 'react-router-dom'
import { Home, Bookmark, Archive, UsersRound, LifeBuoy } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'

const navItems = [
  { icon: Home, path: routePaths.dashboard, label: 'Home' },
  { icon: Bookmark, path: routePaths.saved, label: 'Saved' },
  { icon: Archive, path: routePaths.archived, label: 'Archived' },
  { icon: UsersRound, path: routePaths.communities, label: 'Communities' },
  { icon: LifeBuoy, path: routePaths.support, label: 'Support Desk' },
]

export const DashboardSidebar = () => {
  return (
    <aside
      className="fixed bottom-0 left-0 top-[54px] z-20 hidden w-[220px] flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] px-[10px] py-4 transition-all duration-200 lg:flex"
      aria-label="Sidebar navigation"
    >
      <nav className="flex flex-1 flex-col gap-[4px]">
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            end
            to={item.path}
            className={({ isActive }) =>
              [
                'flex h-[48px] w-full items-center gap-3 rounded-[14px] px-[14px] transition-all duration-200',
                isActive
                  ? 'bg-[var(--bg-hover)] font-bold text-[var(--text-primary)]'
                  : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative shrink-0">
                  <item.icon
                    size={20}
                    strokeWidth={isActive ? 2.5 : 1.8}
                    className={isActive ? 'text-[var(--text-primary)]' : ''}
                  />
                </span>
                <span
                  className={[
                    'whitespace-nowrap text-[15px] transition-all duration-200',
                    isActive ? 'font-bold text-[var(--text-primary)]' : 'font-medium',
                  ].join(' ')}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
