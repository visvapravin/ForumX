import { useCallback } from 'react'
import { authService } from '../services/authService'
import { useAuthStore } from '../store/authStore'

export const useLogout = () => {
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const clearSession = useAuthStore((state) => state.clearSession)

  return useCallback(async () => {
    try {
      await authService.logout(refreshToken)
    } finally {
      clearSession()
    }
  }, [clearSession, refreshToken])
}
