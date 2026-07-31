export const routePaths = {
  home: '/',
  login: '/login',
  register: '/register',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  askQuestion: '/ask',
  dashboard: '/dashboard',
  questions: '/questions',
  saved: '/saved',
  archived: '/archived',
  communities: '/communities',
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
  adminTenants: '/admin/tenants',
  adminContent: '/admin/content',
  adminSystem: '/admin/system',
} as const

export type RoutePath = (typeof routePaths)[keyof typeof routePaths]
