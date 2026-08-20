const accessTokenKey  = 'forumx.accessToken'
const refreshTokenKey = 'forumx.refreshToken'
const rememberMeKey   = 'forumx.rememberMe'
const userKey         = 'forumx.user'

export const tokenStorage = {

  save(accessToken: string, refreshToken: string | undefined, _rememberMe?: boolean) {
    localStorage.setItem(rememberMeKey, 'true')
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
    let parsed: any = undefined
    const raw = localStorage.getItem(userKey) ?? sessionStorage.getItem(userKey)
    if (raw) {
      try {
        parsed = JSON.parse(raw)
      } catch { /* ignore */ }
    }

    // Always inspect active JWT access token to ensure tenantSlug and scope are present and accurate
    const token = this.getAccessToken()
    if (token) {
      try {
        const payloadBase64 = token.split('.')[1]
        if (payloadBase64) {
          const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')))
          const sub = (decoded.sub || '').trim()
          if (sub) {
            const tokenUser = {
              userId: decoded.user_id,
              username: decoded.username || sub,
              displayName: decoded.username || sub,
              email: decoded.email || (sub.includes('@') ? sub : ''),
              tenantId: decoded.tenant_id ?? null,
              tenantSlug: decoded.tenant_slug ?? undefined,
              scope: decoded.scope ?? (decoded.tenant_id ? 'TENANT' : 'PLATFORM'),
              roles: decoded.roles || ['USER'],
              permissions: decoded.permissions || [],
            }
            if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
              return {
                ...tokenUser,
                ...parsed,
                tenantSlug: parsed.tenantSlug || tokenUser.tenantSlug,
                scope: parsed.scope || tokenUser.scope,
                tenantId: parsed.tenantId ?? tokenUser.tenantId,
              }
            }
            return tokenUser
          }
        }
      } catch { /* ignore */ }
    }

    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
      return parsed
    }
    return undefined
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
    sessionStorage.removeItem(rememberMeKey)
    sessionStorage.removeItem(userKey)
  },
}
