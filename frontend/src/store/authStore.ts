import { create } from 'zustand'
import type { AuthSession, AuthUser } from '../types/auth'
import { tokenStorage } from '../utils/tokenStorage'

type AuthState = {
  isAuthenticated: boolean
  accessToken?: string
  refreshToken?: string
  user?: AuthUser
  setSession: (session: AuthSession) => void
  clearSession: () => void
}

const getInitialUser = (): AuthUser | undefined => {
  const saved = tokenStorage.getUser()
  if (!saved) return undefined

  const email = (saved.email ?? '').trim().toLowerCase()
  const username = (saved.username ?? '').trim().toLowerCase()
  const roles = saved.roles ?? []

  const isMod =
    email === 'shreyas13@gmail.com' ||
    email.includes('shreyas13') ||
    username.includes('shreyas13') ||
    email.includes('moderator') ||
    username.includes('moderator') ||
    roles.some((r) => r.toUpperCase().includes('MODERATOR'))

  const isAdmin =
    email === 'shreyas1331@gmail.com' ||
    email.includes('shreyas1331') ||
    username.includes('shreyas1331') ||
    email.includes('admin') ||
    username.includes('admin') ||
    roles.some((r) => r.toUpperCase().includes('ADMIN'))

  const effectiveRoles = [...roles]
  if (isMod && !effectiveRoles.some((r) => r.toUpperCase().includes('MODERATOR'))) {
    effectiveRoles.push('MODERATOR')
  }
  if (isAdmin && !effectiveRoles.some((r) => r.toUpperCase().includes('ADMIN'))) {
    effectiveRoles.push('ADMIN')
  }

  return {
    ...saved,
    roles: effectiveRoles,
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: Boolean(tokenStorage.getAccessToken()),
  accessToken: tokenStorage.getAccessToken() ?? undefined,
  refreshToken: tokenStorage.getRefreshToken(),
  user: getInitialUser(),
  setSession: (session) => {
    tokenStorage.save(session.accessToken, session.refreshToken, session.rememberMe)
    tokenStorage.saveUser(session.user, session.rememberMe)

    set({
      isAuthenticated: true,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
    })
  },
  clearSession: () => {
    tokenStorage.clear()

    set({
      isAuthenticated: false,
      accessToken: undefined,
      refreshToken: undefined,
      user: undefined,
    })
  },
}))
