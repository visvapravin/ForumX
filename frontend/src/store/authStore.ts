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
  return saved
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
