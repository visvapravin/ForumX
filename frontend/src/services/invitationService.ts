import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'

export interface ValidateTenantAdminInvitationResponse {
  tenantName: string
  tenantSlug: string
  email: string
  expiresAt: string
  valid: boolean
}

export interface AcceptTenantAdminInvitationRequest {
  token: string
  username: string
  password: string
  confirmPassword: string
  displayName?: string
}

export interface AcceptTenantAdminInvitationResponse {
  message: string
  loginRequired: boolean
  username: string
  email: string
  tenantSlug: string
  nextAction: string
}

export interface ValidateModeratorInvitationResponse {
  tenantName: string
  tenantSlug: string
  email: string
  expiresAt: string
  valid: boolean
}

export interface AcceptModeratorInvitationRequest {
  token: string
  username: string
  password: string
  confirmPassword: string
}

export interface AcceptModeratorInvitationResponse {
  userId: number
  username: string
  email: string
  tenantSlug: string
  message: string
}

export const invitationService = {
  /**
   * Validates a Tenant Admin invitation token.
   * Calls GET /api/v1/auth/tenant-admin-invitations/validate?token=...
   */
  async validateTenantAdminInvitation(token: string): Promise<ValidateTenantAdminInvitationResponse> {
    const res = await apiClient.get<ApiResponse<ValidateTenantAdminInvitationResponse>>(
      '/v1/auth/tenant-admin-invitations/validate',
      { params: { token } },
    )
    return res.data?.data
  },

  /**
   * Accepts a Tenant Admin invitation and onboards the initial TENANT_ADMIN.
   * Calls POST /api/v1/auth/tenant-admin-invitations/accept
   */
  async acceptTenantAdminInvitation(
    payload: AcceptTenantAdminInvitationRequest,
  ): Promise<AcceptTenantAdminInvitationResponse> {
    const res = await apiClient.post<ApiResponse<AcceptTenantAdminInvitationResponse>>(
      '/v1/auth/tenant-admin-invitations/accept',
      payload,
    )
    return res.data?.data
  },

  /**
   * Validates a Moderator invitation token.
   * Calls GET /api/v1/invitations/validate?token=...
   */
  async validateModeratorInvitation(token: string): Promise<ValidateModeratorInvitationResponse> {
    const res = await apiClient.get<ApiResponse<ValidateModeratorInvitationResponse>>(
      '/v1/invitations/validate',
      { params: { token } },
    )
    return res.data?.data
  },

  /**
   * Accepts a Moderator invitation and creates the MODERATOR account.
   * Calls POST /api/v1/invitations/accept
   */
  async acceptModeratorInvitation(
    payload: AcceptModeratorInvitationRequest,
  ): Promise<AcceptModeratorInvitationResponse> {
    const res = await apiClient.post<ApiResponse<AcceptModeratorInvitationResponse>>(
      '/v1/invitations/accept',
      payload,
    )
    return res.data?.data
  },
}
