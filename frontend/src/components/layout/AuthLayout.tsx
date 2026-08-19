import { Outlet } from 'react-router-dom'
import { useThemeStore } from '../../store/themeStore'

export const AuthLayout = () => {
  const theme = useThemeStore((state) => state.theme)

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-[#070d1b] px-3 py-3 text-white sm:px-4 sm:py-6"
      data-theme={theme}
    >
      <Outlet />
    </main>
  )
}
