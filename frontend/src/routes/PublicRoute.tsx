import { Navigate, Outlet } from 'react-router-dom'
import { routePaths } from './routePaths'
import { useAuthStore } from '../store/authStore'

export const PublicRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  if (isAuthenticated) {
    return <Navigate to={routePaths.dashboard} replace />
  }

  return <Outlet />
}
