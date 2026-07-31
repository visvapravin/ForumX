import axios from 'axios'
import { apiClient } from './apiClient'
import type {
  ApiErrorResponse,
  ApiResponse,
  CompleteRegistrationRequest,
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
  RegistrationOtpVerificationRequest,
  RegistrationVerificationRequest,
  RegistrationVerificationResponse,
} from '../types/auth'

export type AuthApiError = {
  message: string
  validationErrors: Record<string, string>
  status?: number
}

const authBasePath = '/v1/auth'

const normalizeApiError = (error: unknown): AuthApiError => {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return {
      message: 'Something went wrong. Please try again.',
      validationErrors: {},
    }
  }

  const response = error.response?.data
  const data = response?.data

  if (!error.response) {
    return {
      message: 'Cannot connect to the backend server. Please start the backend and try again.',
      validationErrors: {},
    }
  }

  return {
    message: data?.message ?? response?.message ?? error.message,
    validationErrors: data?.validationErrors ?? {},
    status: error.response?.status,
  }
}

const unwrapResponse = <T>(response: ApiResponse<T>) => response.data

export const authService = {
  async login(payload: LoginRequest) {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(`${authBasePath}/login`, payload)
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async register(payload: RegisterRequest) {
    try {
      const response = await apiClient.post<ApiResponse<RegisterResponse>>(`${authBasePath}/register`, payload)
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async sendRegistrationVerification(payload: RegistrationVerificationRequest) {
    try {
      const response = await apiClient.post<ApiResponse<RegistrationVerificationResponse>>(
        `${authBasePath}/registration/send-verification`,
        payload,
      )
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async verifyRegistrationEmail(token: string) {
    try {
      const response = await apiClient.get<ApiResponse<RegistrationVerificationResponse>>(
        `${authBasePath}/registration/verify-email`,
        { params: { token } },
      )
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async verifyRegistrationOtp(payload: RegistrationOtpVerificationRequest) {
    try {
      const response = await apiClient.post<ApiResponse<RegistrationVerificationResponse>>(
        `${authBasePath}/registration/verify-otp`,
        payload,
      )
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async completeRegistration(payload: CompleteRegistrationRequest) {
    try {
      const response = await apiClient.post<ApiResponse<RegisterResponse>>(
        `${authBasePath}/registration/complete`,
        payload,
      )
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async refresh(refreshToken: string) {
    try {
      const response = await apiClient.post<ApiResponse<RefreshTokenResponse>>(`${authBasePath}/refresh`, {
        refreshToken,
      })
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async logout(refreshToken?: string) {
    if (!refreshToken) {
      return
    }

    try {
      await apiClient.post<ApiResponse<null>>(`${authBasePath}/logout`, { refreshToken })
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async verifyEmail(token: string) {
    try {
      await apiClient.get<ApiResponse<null>>(`${authBasePath}/verify-email`, {
        params: { token },
      })
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async getMe() {
    try {
      const response = await apiClient.get<ApiResponse<{
        userId: number
        username: string
        email: string
        phoneNumber?: string
        displayName?: string
        firstName?: string
        lastName?: string
        tenantId: number
        tenantSlug: string
        active: boolean
        enabled: boolean
        roles: string[]
        permissions: string[]
      }>>(`${authBasePath}/me`)
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async googleLogin(idToken: string) {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(`${authBasePath}/google`, {
        tenantSlug: 'default',
        idToken,
      })
      return unwrapResponse(response.data)
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async forgotPassword(email: string) {
    try {
      await apiClient.post<ApiResponse<null>>(`${authBasePath}/forgot-password`, { email })
    } catch (error) {
      throw normalizeApiError(error)
    }
  },

  async resetPassword(token: string, newPassword: string, confirmPassword: string) {
    try {
      await apiClient.post<ApiResponse<null>>(`${authBasePath}/reset-password`, {
        token,
        newPassword,
        confirmPassword,
      })
    } catch (error) {
      throw normalizeApiError(error)
    }
  },
}
