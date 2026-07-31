import axios from 'axios'
import { env } from '../config/env'
import { tokenStorage } from '../utils/tokenStorage'

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ── Request interceptor: attach access token ────────────────────────────
apiClient.interceptors.request.use((config) => {
  if (!config.url?.includes('/v1/support/tickets')) {
    const accessToken = tokenStorage.getAccessToken()
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
  }
  return config
})

// ── Response interceptor: auto-refresh on 401 ───────────────────────────
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

const processQueue = (newToken: string) => {
  refreshQueue.forEach((cb) => cb(newToken))
  refreshQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Only attempt refresh on 401 and only once per request
    if (error.response?.status !== 401 || originalRequest._retried) {
      return Promise.reject(error)
    }

    const refreshToken = tokenStorage.getRefreshToken()

    // No refresh token — do not hard redirect to /login on background GET requests or tickets
    if (!refreshToken) {
      if (originalRequest?.method?.toLowerCase() === 'get' || originalRequest?.url?.includes('/support/tickets')) {
        return Promise.reject(error)
      }
      tokenStorage.clear()
      window.location.href = '/login'
      return Promise.reject(error)
    }

    originalRequest._retried = true

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push((newToken: string) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          resolve(apiClient(originalRequest))
        })
      })
    }

    isRefreshing = true

    try {
      const response = await axios.post(
        `${env.apiBaseUrl}/v1/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } },
      )

      const newAccessToken = response.data?.data?.accessToken
      if (!newAccessToken) throw new Error('No access token in refresh response')

      // Save new token — preserve rememberMe setting
      const rememberMe = tokenStorage.getRememberMe()
      tokenStorage.save(newAccessToken, refreshToken, rememberMe)
      tokenStorage.saveUser(tokenStorage.getUser() ?? {}, rememberMe)

      // Update default header for future requests
      apiClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`

      // Retry all queued requests with new token
      processQueue(newAccessToken)

      // Retry original request
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
      return apiClient(originalRequest)
    } catch (refreshError) {
      // Refresh failed — clear session and redirect to login
      refreshQueue = []
      tokenStorage.clear()
      window.location.href = '/login'
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)
