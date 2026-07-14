export const routePaths = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  questions: '/questions',
  profile: '/profile',
  notifications: '/notifications',
  admin: '/admin',
} as const

export type RoutePath = (typeof routePaths)[keyof typeof routePaths]
