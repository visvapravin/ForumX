export const routePaths = {
  home: '/',
  login: '/login',
  register: '/register',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  acceptInvitation: '/accept-invitation',
  acceptAdminInvitation: '/accept-admin-invitation',
  acceptTenantAdminInvitation: '/accept-tenant-admin-invitation',
  askQuestion: '/ask',
  dashboard: '/dashboard',
  questions: '/questions',
  saved: '/saved',
  archived: '/archived',
  questionDetail: '/questions/:id',
  profile: '/profile',
  notifications: '/notifications',
  support: '/support',

  // Moderator routes
  moderator: '/moderator',
  moderatorWaiting: '/moderator/waiting',
  moderatorOpen: '/moderator/open',
  moderatorClosed: '/moderator/closed',

  // Admin routes
  admin: '/admin',
  adminUsers: '/admin/users',
  adminModerators: '/admin/moderators',
  adminTickets: '/admin/tickets',
  adminSettings: '/admin/settings',
  adminTenants: '/admin/tenants',
  adminContent: '/admin/content',
  adminSystem: '/admin/system',
} as const

export type RoutePath = (typeof routePaths)[keyof typeof routePaths]
