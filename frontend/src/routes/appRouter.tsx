import { createBrowserRouter, Navigate } from 'react-router-dom'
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
import { CommunitiesPage } from '../pages/communities/CommunitiesPage'
import { CommunityDetailPage } from '../pages/communities/CommunityDetailPage'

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

const RootRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)

  if (!isAuthenticated) {
    return <Navigate to={routePaths.login} replace />
  }

  const userRoles = user?.roles ?? []
  const isPlatformAdmin = userRoles.some((r) => r.toUpperCase().includes('PLATFORM_ADMIN'))
  const isTenantAdmin =
    userRoles.some((r) => r.toUpperCase().includes('TENANT_ADMIN')) ||
    userRoles.some((r) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'ROLE_ADMIN')
  const isModerator = userRoles.some((r) => r.toUpperCase().includes('MODERATOR'))

  if (isPlatformAdmin || isTenantAdmin) {
    return <Navigate to={routePaths.admin} replace />
  }

  if (isModerator) {
    return <Navigate to={routePaths.moderator} replace />
  }

  return <Navigate to={routePaths.dashboard} replace />
}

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
          { path: routePaths.acceptInvitation, element: <AcceptInvitationPage /> },
          { path: routePaths.acceptTenantAdminInvitation, element: <AcceptInvitationPage /> },
        ],
      },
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
          { path: routePaths.communities, element: <CommunitiesPage /> },
          { path: '/communities/:id', element: <CommunityDetailPage /> },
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
  {
    element: <ProtectedRoute allowedRoles={['ADMIN', 'TENANT_ADMIN', 'PLATFORM_ADMIN']} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: routePaths.admin, element: <AdminDashboardPage /> },
          { path: routePaths.adminUsers, element: <UserGovernancePage /> },
          { path: routePaths.adminModerators, element: <ModeratorManagementPage /> },
          { path: routePaths.adminTickets, element: <SupportTicketManagementPage /> },
          { path: routePaths.adminSettings, element: <PlatformSettingsPage /> },
          { path: routePaths.adminTenants, element: <TenantManagementPage /> },
          { path: routePaths.adminContent, element: <OpenConversationsPage /> },
          { path: routePaths.adminSystem, element: <AdminDashboardPage /> },
        ],
      },
    ],
  },

  {
    path: '*',
    element: <NotFoundPage />,
  },
])
