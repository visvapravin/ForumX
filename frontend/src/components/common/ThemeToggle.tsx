import { Moon, Sun } from 'lucide-react'
import { useThemeStore } from '../../store/themeStore'

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useThemeStore()
  const isDark = theme === 'dark'

  return (
    <button
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="relative flex size-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6]"
      title={isDark ? 'Light mode' : 'Dark mode'}
      type="button"
      onClick={toggleTheme}
    >
      <Sun
        aria-hidden="true"
        className={[
          'absolute transition-all duration-300',
          isDark ? 'scale-100 opacity-100 rotate-0' : 'scale-50 opacity-0 rotate-90',
        ].join(' ')}
        size={20}
      />
      <Moon
        aria-hidden="true"
        className={[
          'absolute transition-all duration-300',
          !isDark ? 'scale-100 opacity-100 rotate-0' : 'scale-50 opacity-0 -rotate-90',
        ].join(' ')}
        size={20}
      />
    </button>
  )
}
