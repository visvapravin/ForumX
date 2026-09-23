export const routePaths = {
  home: '/',

  // ── Platform-Scoped Routes ──────────────────────────────────────────────────
  platform: {
    login: '/platform/login',
    dashboard: '/platform/dashboard',
    tenants: '/platform/tenants',
    settings: '/platform/settings',
  },

  // ── Tenant-Scoped Routes ────────────────────────────────────────────────────
  tenant: {
    home: (slug: string) => `/${slug}`,
    login: (slug: string) => `/${slug}/login`,
    signup: (slug: string) => `/${slug}/signup`,
    register: (slug: string) => `/${slug}/register`,
    verifyEmail: (slug: string) => `/${slug}/verify-email`,
    forgotPassword: (slug: string) => `/${slug}/forgot-password`,
    resetPassword: (slug: string) => `/${slug}/reset-password`,

    // Customer Workspace
    dashboard: (slug: string) => `/${slug}/dashboard`,
    questions: (slug: string) => `/${slug}/questions`,
    questionDetail: (slug: string, id: string | number) => `/${slug}/questions/${id}`,
    ask: (slug: string) => `/${slug}/ask`,
    saved: (slug: string) => `/${slug}/saved`,
    archived: (slug: string) => `/${slug}/archived`,
    profile: (slug: string) => `/${slug}/profile`,
    notifications: (slug: string) => `/${slug}/notifications`,
    support: (slug: string) => `/${slug}/support`,

    // Moderator
    moderator: (slug: string) => `/${slug}/moderator`,
    moderatorWaiting: (slug: string) => `/${slug}/moderator/waiting`,
    moderatorOpen: (slug: string) => `/${slug}/moderator/open`,
    moderatorClosed: (slug: string) => `/${slug}/moderator/closed`,

    // Tenant Admin
    admin: (slug: string) => `/${slug}/admin`,
    adminUsers: (slug: string) => `/${slug}/admin/users`,
    adminModerators: (slug: string) => `/${slug}/admin/moderators`,
    adminTickets: (slug: string) => `/${slug}/admin/tickets`,
    adminSettings: (slug: string) => `/${slug}/admin/settings`,
  },

  // ── Global Special / Invitation Routes ──────────────────────────────────────
  acceptInvitation: '/accept-invitation',
  acceptAdminInvitation: '/accept-admin-invitation',
  acceptTenantAdminInvitation: '/accept-tenant-admin-invitation',
  verifyEmail: '/verify-email',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',

  // ── Legacy Aliases (retained for backward compatibility) ───────────────────
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  questions: '/questions',
  askQuestion: '/ask',
  saved: '/saved',
  archived: '/archived',
  questionDetail: '/questions/:id',
  profile: '/profile',
  notifications: '/notifications',
  support: '/support',
  moderator: '/moderator',
  moderatorWaiting: '/moderator/waiting',
  moderatorOpen: '/moderator/open',
  moderatorClosed: '/moderator/closed',
  admin: '/admin',
  adminUsers: '/admin/users',
  adminModerators: '/admin/moderators',
  adminTickets: '/admin/tickets',
  adminSettings: '/admin/settings',
  adminTenants: '/admin/tenants',
  adminContent: '/admin/content',
  adminSystem: '/admin/system',
} as const

export type RoutePath = typeof routePaths
