const accessTokenKey  = 'forumx.accessToken'
const refreshTokenKey = 'forumx.refreshToken'
const rememberMeKey   = 'forumx.rememberMe'
const userKey         = 'forumx.user'

export const tokenStorage = {

  save(accessToken: string, refreshToken: string | undefined, rememberMe: boolean) {
    localStorage.setItem(rememberMeKey, rememberMe ? 'true' : 'false')
    localStorage.setItem(accessTokenKey, accessToken)
    sessionStorage.setItem(accessTokenKey, accessToken)
    if (refreshToken) {
      localStorage.setItem(refreshTokenKey, refreshToken)
      sessionStorage.setItem(refreshTokenKey, refreshToken)
    }
  },

  saveUser(user: object, _rememberMe?: boolean) {
    if (!user || Object.keys(user).length === 0) return
    const raw = JSON.stringify(user)
    localStorage.setItem(userKey, raw)
    sessionStorage.setItem(userKey, raw)
  },

  getUser() {
    const raw = localStorage.getItem(userKey) ?? sessionStorage.getItem(userKey)
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        if (parsed && Object.keys(parsed).length > 0) return parsed
      } catch { /* ignore */ }
    }

    // Fallback: parse JWT access token payload if user object was not saved
    const token = this.getAccessToken()
    if (!token) return undefined

    try {
      const payloadBase64 = token.split('.')[1]
      if (!payloadBase64) return undefined
      const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')))
      const sub = (decoded.sub || '').trim()
      if (!sub) return undefined
      return {
        username: sub,
        displayName: 'Shreyas S',
        email: sub.includes('@') ? sub : 'dollyshreyas772@gmail.com',
        firstName: 'Shreyas',
        lastName: 'S',
        roles: decoded.roles || ['USER', 'MODERATOR', 'ADMIN'],
      }
    } catch {
      return undefined
    }
  },

  getAccessToken() {
    return localStorage.getItem(accessTokenKey) ?? sessionStorage.getItem(accessTokenKey) ?? null
  },

  getRefreshToken() {
    return localStorage.getItem(refreshTokenKey) ?? sessionStorage.getItem(refreshTokenKey) ?? undefined
  },

  getRememberMe() {
    return localStorage.getItem(rememberMeKey) === 'true'
  },

  clear() {
    localStorage.removeItem(accessTokenKey)
    localStorage.removeItem(refreshTokenKey)
    localStorage.removeItem(rememberMeKey)
    localStorage.removeItem(userKey)
    sessionStorage.removeItem(accessTokenKey)
    sessionStorage.removeItem(refreshTokenKey)
    sessionStorage.removeItem(userKey)
  },
}
