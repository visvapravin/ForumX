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
  firstName: string
  lastName: string
  displayName: string
  phoneNumber?: string
  company?: string
  department?: string
  jobTitle?: string
  timezone?: string
  locale?: string
}

export type RegistrationVerificationRequest = {
  tenantSlug: string
  email: string
}

export type RegistrationOtpVerificationRequest = {
  tenantSlug: string
  email: string
  otp: string
}

export type CompleteRegistrationRequest = {
  email: string
  firstName: string
  lastName: string
  dateOfBirth: string
  phoneNumber: string
  password: string
  confirmPassword: string
}

export type AuthUser = {
  userId: number
  username: string
  displayName?: string
  firstName?: string
  lastName?: string
  email: string
  tenantId: number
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
