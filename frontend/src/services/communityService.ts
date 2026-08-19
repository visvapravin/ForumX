import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'
import type { QuestionResponse } from './questionService'

export type CommunityResponse = {
  id: number
  name: string
  category: string
  description: string
  icon: string
  bannerColor: string
  membersCount: number
  joined: boolean
  pendingApproval?: boolean
  isAuthor?: boolean
  creatorId?: number
  type?: string
  isMature?: boolean
  createdAt: string
}

export type JoinRequestResponse = {
  id: number
  communityId: number
  userId: number
  userName: string
  userUsername?: string
  userAvatarUrl?: string
  status: string
  requestedAt: string
}

export type CommunityChatMessageResponse = {
  id: number
  communityId: number
  userId: number
  senderName: string
  senderUsername?: string
  content: string
  createdAt: string
}

export type CreateCommunityRequest = {
  name: string
  category: string
  description?: string
  icon?: string
  bannerColor?: string
  type?: string
  isMature?: boolean
}

const BASE = '/v1/communities'

export const communityService = {
  async getAllCommunities(): Promise<CommunityResponse[]> {
    const r = await apiClient.get<ApiResponse<CommunityResponse[]>>(BASE)
    return r.data.data
  },

  async getCommunity(id: number): Promise<CommunityResponse> {
    const r = await apiClient.get<ApiResponse<CommunityResponse>>(`${BASE}/${id}`)
    return r.data.data
  },

  async createCommunity(data: CreateCommunityRequest): Promise<CommunityResponse> {
    const r = await apiClient.post<ApiResponse<CommunityResponse>>(BASE, data)
    return r.data.data
  },

  async toggleJoin(id: number): Promise<CommunityResponse> {
    const r = await apiClient.post<ApiResponse<CommunityResponse>>(`${BASE}/${id}/join`)
    return r.data.data
  },

  async getCommunityQuestions(id: number): Promise<QuestionResponse[]> {
    const r = await apiClient.get<ApiResponse<QuestionResponse[]>>(`${BASE}/${id}/questions`)
    return r.data.data
  },

  async getJoinRequests(id: number): Promise<JoinRequestResponse[]> {
    const r = await apiClient.get<ApiResponse<JoinRequestResponse[]>>(`${BASE}/${id}/join-requests`)
    return r.data.data
  },

  async approveJoinRequest(id: number, requestId: number): Promise<CommunityResponse> {
    const r = await apiClient.post<ApiResponse<CommunityResponse>>(`${BASE}/${id}/join-requests/${requestId}/approve`)
    return r.data.data
  },

  async rejectJoinRequest(id: number, requestId: number): Promise<CommunityResponse> {
    const r = await apiClient.post<ApiResponse<CommunityResponse>>(`${BASE}/${id}/join-requests/${requestId}/reject`)
    return r.data.data
  },

  async getCommunityChatMessages(id: number): Promise<CommunityChatMessageResponse[]> {
    const r = await apiClient.get<ApiResponse<CommunityChatMessageResponse[]>>(`${BASE}/${id}/chat/messages`)
    return r.data.data
  },

  async sendCommunityChatMessage(id: number, content: string): Promise<CommunityChatMessageResponse> {
    const r = await apiClient.post<ApiResponse<CommunityChatMessageResponse>>(`${BASE}/${id}/chat/messages`, { content })
    return r.data.data
  },
}
