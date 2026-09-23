import { createBrowserRouter, Navigate, useParams } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { tokenStorage } from '../utils/tokenStorage'

// Pages
import { LoginPage } from '../pages/auth/LoginPage'
import { PlatformLoginPage } from '../pages/auth/PlatformLoginPage'
import { RegisterPage } from '../pages/auth/RegisterPage'
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage'
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage'
import { AcceptInvitationPage } from '../pages/auth/AcceptInvitationPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { NotificationsPage } from '../pages/notifications/NotificationsPage'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { QuestionsPage } from '../pages/questions/QuestionsPage'
import { AskQuestionPage } from '../pages/questions/AskQuestionPage'
import { QuestionDetailPage } from '../pages/questions/QuestionDetailPage'
import { SavedQuestionsPage } from '../pages/questions/SavedQuestionsPage'
import { ArchivedQuestionsPage } from '../pages/questions/ArchivedQuestionsPage'
import { UserSupportPage } from '../pages/support/UserSupportPage'

// Moderator Pages & Layout
import { ModeratorLayout } from '../components/layout/ModeratorLayout'
import { ModeratorDashboardPage } from '../pages/moderator/ModeratorDashboardPage'
import { WaitingCustomersPage } from '../pages/moderator/WaitingCustomersPage'
import { OpenConversationsPage } from '../pages/moderator/OpenConversationsPage'
import { ClosedConversationsPage } from '../pages/moderator/ClosedConversationsPage'

// Admin Pages & Layout
import { AdminLayout } from '../components/layout/AdminLayout'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { UserGovernancePage } from '../pages/admin/UserGovernancePage'
import { ModeratorManagementPage } from '../pages/admin/ModeratorManagementPage'
import { SupportTicketManagementPage } from '../pages/admin/SupportTicketManagementPage'
import { PlatformSettingsPage } from '../pages/admin/PlatformSettingsPage'
import { TenantManagementPage } from '../pages/admin/TenantManagementPage'

// Layouts & Guards
import { AppLayout } from '../components/layout/AppLayout'
import { AuthLayout } from '../components/layout/AuthLayout'
import { NotFoundPage } from '../pages/common/NotFoundPage'
import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'
import { TenantContextGuard } from './TenantContextGuard'
import { routePaths } from './routePaths'

// ── Root Redirect ─────────────────────────────────────────────────────────────

const RootRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()

  if (!isAuthenticated) {
    return <Navigate to={routePaths.platform.login} replace />
  }

  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const userTenantSlug = user?.tenantSlug?.toLowerCase()

  if (isPlatformAdmin || user?.scope === 'PLATFORM') {
    return <Navigate to={routePaths.platform.dashboard} replace />
  }

  if (userTenantSlug) {
    const isTenantAdmin =
      userRoles.some((r: string) => r.toUpperCase().includes('TENANT_ADMIN')) ||
      userRoles.some((r: string) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
    const isModerator = userRoles.some((r: string) => r.toUpperCase().includes('MODERATOR'))

    if (isTenantAdmin) {
      return <Navigate to={routePaths.tenant.admin(userTenantSlug)} replace />
    }
    if (isModerator) {
      return <Navigate to={routePaths.tenant.moderator(userTenantSlug)} replace />
    }
    return <Navigate to={routePaths.tenant.dashboard(userTenantSlug)} replace />
  }

  return <Navigate to={routePaths.platform.login} replace />
}

// ── Tenant Landing Redirect (e.g. /:tenantSlug) ──────────────────────────────

const TenantLandingRedirect = () => {
  const { tenantSlug } = useParams<{ tenantSlug: string }>()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()

  if (!tenantSlug) {
    return <NotFoundPage />
  }

  const normalized = tenantSlug.trim().toLowerCase()

  if (isAuthenticated && user?.tenantSlug?.toLowerCase() === normalized) {
    const userRoles = user.roles ?? []
    const isTenantAdmin =
      userRoles.some((r: string) => r.toUpperCase().includes('TENANT_ADMIN')) ||
      userRoles.some((r: string) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
    const isModerator = userRoles.some((r: string) => r.toUpperCase().includes('MODERATOR'))

    if (isTenantAdmin) {
      return <Navigate to={routePaths.tenant.admin(normalized)} replace />
    }
    if (isModerator) {
      return <Navigate to={routePaths.tenant.moderator(normalized)} replace />
    }
    return <Navigate to={routePaths.tenant.dashboard(normalized)} replace />
  }

  return <Navigate to={routePaths.tenant.login(normalized)} replace />
}

// ── Router Configuration ──────────────────────────────────────────────────────

export const appRouter = createBrowserRouter([
  // 1. Root Route
  {
    path: routePaths.home,
    element: <RootRedirect />,
  },

  // 2. Platform Authentication (Platform Admin only)
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: routePaths.platform.login, element: <PlatformLoginPage /> },
        ],
      },
    ],
  },

  // 3. Platform Administration Protected Namespace (/platform/...)
  {
    path: '/platform',
    element: <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'tenants',   element: <TenantManagementPage /> },
          { path: 'settings',  element: <PlatformSettingsPage /> },
          { path: '',          element: <Navigate to="/platform/dashboard" replace /> },
        ],
      },
    ],
  },

  // 4. Global Special & Invitation Routes (Higher priority than /:tenantSlug)
  {
    element: <AuthLayout />,
    children: [
      { path: routePaths.acceptAdminInvitation, element: <AcceptInvitationPage /> },
      { path: routePaths.acceptTenantAdminInvitation, element: <AcceptInvitationPage /> },
      { path: routePaths.acceptInvitation, element: <AcceptInvitationPage /> },
      { path: routePaths.verifyEmail, element: <VerifyEmailPage /> },
      { path: routePaths.forgotPassword, element: <ForgotPasswordPage /> },
      { path: routePaths.resetPassword, element: <ResetPasswordPage /> },
    ],
  },

  // 5. Tenant Public Routes (/:tenantSlug/login, /:tenantSlug/signup, etc.)
  {
    path: '/:tenantSlug',
    children: [
      {
        index: true,
        element: <TenantLandingRedirect />,
      },
      {
        element: <PublicRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'signup', element: <RegisterPage /> },
              { path: 'register', element: <RegisterPage /> },
              { path: 'verify-email', element: <VerifyEmailPage /> },
              { path: 'forgot-password', element: <ForgotPasswordPage /> },
              { path: 'reset-password', element: <ResetPasswordPage /> },
            ],
          },
        ],
      },

      // 6. Tenant Authenticated Routes (Guarded by TenantContextGuard)
      {
        element: <TenantContextGuard />,
        children: [
          // Customer Workspace
          {
            element: <ProtectedRoute />,
            children: [
              {
                element: <AppLayout />,
                children: [
                  { path: 'dashboard', element: <DashboardPage /> },
                  { path: 'ask', element: <AskQuestionPage /> },
                  { path: 'questions', element: <QuestionsPage /> },
                  { path: 'questions/:id', element: <QuestionDetailPage /> },
                  { path: 'saved', element: <SavedQuestionsPage /> },
                  { path: 'archived', element: <ArchivedQuestionsPage /> },
                  { path: 'profile', element: <ProfilePage /> },
                  { path: 'notifications', element: <NotificationsPage /> },
                  { path: 'support', element: <UserSupportPage /> },
                ],
              },
            ],
          },

          // Tenant Moderator Console
          {
            path: 'moderator',
            element: <ProtectedRoute allowedRoles={['MODERATOR', 'ADMIN', 'TENANT_ADMIN']} />,
            children: [
              {
                element: <ModeratorLayout />,
                children: [
                  { index: true, element: <ModeratorDashboardPage /> },
                  { path: 'waiting', element: <WaitingCustomersPage /> },
                  { path: 'open', element: <OpenConversationsPage /> },
                  { path: 'closed', element: <ClosedConversationsPage /> },
                ],
              },
            ],
          },

          // Tenant Admin Console
          {
            path: 'admin',
            element: <ProtectedRoute allowedRoles={['ADMIN', 'TENANT_ADMIN']} />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  { index: true, element: <AdminDashboardPage /> },
                  { path: 'users', element: <UserGovernancePage /> },
                  { path: 'moderators', element: <ModeratorManagementPage /> },
                  { path: 'tickets', element: <SupportTicketManagementPage /> },
                  { path: 'settings', element: <PlatformSettingsPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 7. Legacy flat URL fallback
  {
    path: '/login',
    element: <Navigate to={routePaths.platform.login} replace />,
  },

  // 8. 404 Catch-All
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
