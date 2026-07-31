import { Outlet } from 'react-router-dom'
import { DashboardNavbar } from '../dashboard/DashboardNavbar'
import { DashboardSidebar } from '../dashboard/DashboardSidebar'

export const AppLayout = () => (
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
