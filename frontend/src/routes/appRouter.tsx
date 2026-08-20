import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

// Pages
import { LoginPage } from '../pages/auth/LoginPage'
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
import { routePaths } from './routePaths'

import { tokenStorage } from '../utils/tokenStorage'

// ── Root redirect based on role ───────────────────────────────────────────────

const RootRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated) || !!tokenStorage.getAccessToken()
  const user = useAuthStore((state) => state.user) || tokenStorage.getUser()

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace />
  }

  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const isTenantAdmin =
    userRoles.some((r: string) => r.toUpperCase().includes('TENANT_ADMIN')) ||
    userRoles.some((r: string) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
  const isModerator = userRoles.some((r: string) => r.toUpperCase().includes('MODERATOR'))

  if (isPlatformAdmin || isTenantAdmin) {
    return <Navigate to={routePaths.admin} replace />
  }

  if (isModerator) {
    return <Navigate to={routePaths.moderator} replace />
  }

  return <Navigate to={routePaths.dashboard} replace />
}

// ── Guard: PLATFORM_ADMIN only (redirects TENANT_ADMIN away) ─────────────────

const PlatformAdminGuard = () => {
  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()
  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  if (!isPlatformAdmin) {
    return <Navigate to={routePaths.admin} replace />
  }
  return <Outlet />
}

// ── Guard: TENANT_ADMIN only (redirects PLATFORM_ADMIN away) ─────────────────

const TenantAdminGuard = () => {
  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()
  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  if (isPlatformAdmin) {
    // Platform admin landed on a tenant-only route — redirect to admin home
    return <Navigate to={routePaths.admin} replace />
  }
  return <Outlet />
}

// ── Router ───────────────────────────────────────────────────────────────────

export const appRouter = createBrowserRouter([
  {
    path: routePaths.home,
    element: <RootRedirect />,
  },
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: routePaths.login, element: <LoginPage /> },
          { path: routePaths.register, element: <RegisterPage /> },
          { path: routePaths.verifyEmail, element: <VerifyEmailPage /> },
          { path: routePaths.forgotPassword, element: <ForgotPasswordPage /> },
          { path: routePaths.resetPassword, element: <ResetPasswordPage /> },
        ],
      },
    ],
  },

  // ── Public Invitation Acceptance (Accessible directly without session blocks) ─
  {
    element: <AuthLayout />,
    children: [
      { path: routePaths.acceptAdminInvitation, element: <AcceptInvitationPage /> },
      { path: routePaths.acceptTenantAdminInvitation, element: <AcceptInvitationPage /> },
      { path: routePaths.acceptInvitation, element: <AcceptInvitationPage /> },
    ],
  },

  // ── Customer User Routes ─────────────────────────────────────────────
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: routePaths.dashboard, element: <DashboardPage /> },
          { path: routePaths.askQuestion, element: <AskQuestionPage /> },
          { path: routePaths.questionDetail, element: <QuestionDetailPage /> },
          { path: routePaths.questions, element: <QuestionsPage /> },
          { path: '/questions/', element: <Navigate to={routePaths.dashboard} replace /> },
          { path: routePaths.saved, element: <SavedQuestionsPage /> },
          { path: routePaths.archived, element: <ArchivedQuestionsPage /> },
          { path: routePaths.profile, element: <ProfilePage /> },
          { path: routePaths.notifications, element: <NotificationsPage /> },
          { path: routePaths.support, element: <UserSupportPage /> },
        ],
      },
    ],
  },

  // ── Moderator Routes ──────────────────────────────────────────────────
  {
    element: <ProtectedRoute allowedRoles={['MODERATOR', 'ADMIN', 'TENANT_ADMIN', 'PLATFORM_ADMIN']} />,
    children: [
      {
        element: <ModeratorLayout />,
        children: [
          { path: routePaths.moderator, element: <ModeratorDashboardPage /> },
          { path: routePaths.moderatorWaiting, element: <WaitingCustomersPage /> },
          { path: routePaths.moderatorOpen, element: <OpenConversationsPage /> },
          { path: routePaths.moderatorClosed, element: <ClosedConversationsPage /> },
        ],
      },
    ],
  },

  // ── Admin Routes ──────────────────────────────────────────────────────
  // All admin routes require ADMIN/TENANT_ADMIN/PLATFORM_ADMIN role
  {
    element: <ProtectedRoute allowedRoles={['ADMIN', 'TENANT_ADMIN', 'PLATFORM_ADMIN']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          // Shared overview — accessible to both PLATFORM_ADMIN and TENANT_ADMIN
          { path: routePaths.admin, element: <AdminDashboardPage /> },

          // ── PLATFORM_ADMIN-only routes ────────────────────────────────
          // TENANT_ADMIN manually entering these paths is redirected to /admin.
          {
            element: <PlatformAdminGuard />,
            children: [
              { path: routePaths.adminTenants, element: <TenantManagementPage /> },
            ],
          },

          // ── TENANT_ADMIN-only routes ──────────────────────────────────
          // PLATFORM_ADMIN manually entering these paths is redirected to /admin.
          {
            element: <TenantAdminGuard />,
            children: [
              { path: routePaths.adminUsers,      element: <UserGovernancePage /> },
              { path: routePaths.adminModerators, element: <ModeratorManagementPage /> },
              { path: routePaths.adminTickets,    element: <SupportTicketManagementPage /> },
            ],
          },

          // Settings accessible to both roles
          { path: routePaths.adminSettings, element: <PlatformSettingsPage /> },

          // Legacy alias routes
          { path: routePaths.adminContent, element: <OpenConversationsPage /> },
          { path: routePaths.adminSystem,  element: <AdminDashboardPage /> },
        ],
      },
    ],
  },

  {
    path: '*',
    element: <NotFoundPage />,
  },
])
