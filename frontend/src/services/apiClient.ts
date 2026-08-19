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
  const accessToken = tokenStorage.getAccessToken()
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

export function extractData<T>(response: { data: any }): T {
  const data = response.data
  if (data && typeof data === 'object' && 'data' in data && data.success !== undefined) {
    return data.data as T
  }
  return data as T
}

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

    // No refresh token — return promise rejection safely without wiping session
    if (!refreshToken) {
      return Promise.reject(error)
    }

    originalRequest._retried = true

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, _reject) => {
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

      // Save new token — preserve session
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
      refreshQueue = []
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)
