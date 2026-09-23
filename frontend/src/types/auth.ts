export type ApiResponse<T> = {
  success: boolean
  message: string
  data: T
  timestamp?: string
  path?: string
}

export type ApiErrorData = {
  success?: boolean
  errorCode?: string
  message?: string
  validationErrors?: Record<string, string>
  timestamp?: string
  path?: string
}

export type ApiErrorResponse = ApiResponse<ApiErrorData | null>

export type LoginRequest = {
  tenantSlug: string
  usernameOrEmail: string
  password: string
  rememberMe: boolean
}

export type RegisterRequest = {
  tenantSlug: string
  username: string
  email: string
  password: string
  confirmPassword: string
}

export type ResendVerificationRequest = {
  email: string
}

export type AuthUser = {
  userId: number
  username: string
  displayName?: string
  firstName?: string
  lastName?: string
  email: string
  tenantId?: number
  tenantSlug?: string
  scope?: 'TENANT' | 'PLATFORM'
  active?: boolean
  enabled?: boolean
  accountNonLocked?: boolean
  accountNonExpired?: boolean
  credentialsNonExpired?: boolean
  roles: string[]
  permissions: string[]
}

export type LoginResponse = AuthUser & {
  accessToken: string
  refreshToken?: string
  tokenType: string
  expiresAt: string
  firstName?: string
  lastName?: string
}

export type RegisterResponse = {
  userId: number
  username: string
  email: string
  tenantId: number
  message: string
}

export type RegistrationVerificationResponse = {
  email: string
  tenantSlug: string
  message: string
  expiresAt: string
  verificationCode?: string
  verificationUrl?: string
  emailDelivered?: boolean
}

export type RefreshTokenResponse = {
  accessToken: string
  refreshToken?: string
  tokenType: string
  expiresAt: string
}

export type AuthSession = {
  accessToken: string
  refreshToken?: string
  user: AuthUser
  rememberMe: boolean
}
