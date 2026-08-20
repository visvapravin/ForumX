import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { DashboardNavbar } from '../dashboard/DashboardNavbar'
import { DashboardSidebar } from '../dashboard/DashboardSidebar'
import { wsService } from '../../services/websocketService'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'

export const AppLayout = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)

  useEffect(() => {
    const token = tokenStorage.getAccessToken()
    if (isAuthenticated && token) {
      wsService.connect()
    } else {
      wsService.disconnect()
    }

    return () => {
      wsService.disconnect()
    }
  }, [isAuthenticated, user?.tenantId, user?.userId])

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg-base)] text-[var(--text-primary)] transition-colors duration-200">
      <DashboardNavbar />
      <DashboardSidebar />

      <main className="min-h-screen pt-[126px] lg:ml-[220px] lg:pt-[74px]">
        <div className="px-4 py-5 sm:px-6 lg:px-6 lg:py-[16px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
