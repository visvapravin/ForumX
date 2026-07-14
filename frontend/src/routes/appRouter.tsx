import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AdminPage } from '../pages/admin/AdminPage'
import { LoginPage } from '../pages/auth/LoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { NotificationsPage } from '../pages/notifications/NotificationsPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { QuestionsPage } from '../pages/questions/QuestionsPage'
import { AppLayout } from '../components/layout/AppLayout'
import { AuthLayout } from '../components/layout/AuthLayout'
import { NotFoundPage } from '../pages/common/NotFoundPage'
import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'
import { routePaths } from './routePaths'

export const appRouter = createBrowserRouter([
  {
    path: routePaths.home,
    element: <Navigate to={routePaths.dashboard} replace />,
  },
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: routePaths.login, element: <LoginPage /> },
          { path: routePaths.register, element: <RegisterPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: routePaths.dashboard, element: <DashboardPage /> },
          { path: routePaths.questions, element: <QuestionsPage /> },
          { path: routePaths.profile, element: <ProfilePage /> },
          { path: routePaths.notifications, element: <NotificationsPage /> },
          { path: routePaths.admin, element: <AdminPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
