import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { routePaths } from './routePaths'
import { useAuthStore } from '../store/authStore'

export const ProtectedRoute = () => {
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace state={{ from: location }} />
  }

  return <Outlet />
}
