import { apiClient } from './apiClient'
import type { ApiResponse } from '../types/auth'

export type CreateQuestionPayload = { title: string; description?: string; communityId?: number }

export type QuestionResponse = {
  id: number
  title: string
  description?: string
  voteCount: number
  answerCount: number
  viewCount: number
  authorName: string
  authorUsername: string
  createdAt: string
  archived?: boolean
  communityId?: number
  communityName?: string
  isCommunityAuthor?: boolean
}

export type QuestionFeedResponse = {
  questions: QuestionResponse[]
  totalQuestions: number
  page: number
  size: number
  hasMore: boolean
}

export type CommentResponse = {
  id: number
  authorName: string
  authorUsername: string
  body: string
  createdAt: string
}

export type VoteResponse = {
  likeCount: number
  dislikeCount: number
  userVote: 'LIKE' | 'DISLIKE' | null
}

export type InteractionState = {
  likeCount: number
  dislikeCount: number
  userVote: 'LIKE' | 'DISLIKE' | null
  bookmarked: boolean
  comments: CommentResponse[]
  viewCount?: number
}

const BASE = '/v1/questions'

export const questionService = {
  async createQuestion(payload: CreateQuestionPayload): Promise<QuestionResponse> {
    const r = await apiClient.post<ApiResponse<QuestionResponse>>(BASE, payload)
    return r.data.data
  },

  async getQuestion(id: number): Promise<QuestionResponse> {
    const r = await apiClient.get<ApiResponse<QuestionResponse>>(`${BASE}/${id}`)
    return r.data.data
  },

  async getFeed(page = 0, size = 20): Promise<QuestionFeedResponse> {
    const r = await apiClient.get<ApiResponse<QuestionFeedResponse>>(`${BASE}/feed`, { params: { page, size } })
    return r.data.data
  },

  async recordView(questionId: number): Promise<void> {
    await apiClient.post(`${BASE}/${questionId}/view`, {})
  },

  async getInteractions(questionId: number): Promise<InteractionState> {
    const r = await apiClient.get<ApiResponse<InteractionState>>(`${BASE}/${questionId}/interactions`)
    return r.data.data
  },

  async vote(questionId: number, voteType: 'LIKE' | 'DISLIKE'): Promise<VoteResponse> {
    const r = await apiClient.post<ApiResponse<VoteResponse>>(`${BASE}/${questionId}/vote`, { voteType })
    return r.data.data
  },

  async getComments(questionId: number): Promise<CommentResponse[]> {
    const r = await apiClient.get<ApiResponse<CommentResponse[]>>(`${BASE}/${questionId}/comments`)
    return r.data.data
  },

  async addComment(questionId: number, body: string): Promise<CommentResponse> {
    const r = await apiClient.post<ApiResponse<CommentResponse>>(`${BASE}/${questionId}/comments`, { body })
    return r.data.data
  },

  async updateQuestion(id: number, payload: CreateQuestionPayload): Promise<QuestionResponse> {
    const r = await apiClient.put<ApiResponse<QuestionResponse>>(`${BASE}/${id}`, payload)
    return r.data.data
  },

  async deleteQuestion(id: number): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`)
  },

  async toggleArchive(id: number): Promise<QuestionResponse> {
    const r = await apiClient.put<ApiResponse<QuestionResponse>>(`${BASE}/${id}/archive`)
    return r.data.data
  },

  async getSavedQuestions(): Promise<QuestionResponse[]> {
    const r = await apiClient.get<ApiResponse<QuestionResponse[]>>(`${BASE}/saved`)
    return r.data.data
  },

  async getArchivedQuestions(): Promise<QuestionResponse[]> {
    const r = await apiClient.get<ApiResponse<QuestionResponse[]>>(`${BASE}/archived`)
    return r.data.data
  },

  async updateComment(commentId: number, body: string): Promise<CommentResponse> {
    const r = await apiClient.put<ApiResponse<CommentResponse>>(`${BASE}/comments/${commentId}`, { body })
    return r.data.data
  },

  async deleteComment(commentId: number): Promise<void> {
    await apiClient.delete(`${BASE}/comments/${commentId}`)
  },

  async toggleBookmark(questionId: number): Promise<boolean> {
    const r = await apiClient.post<ApiResponse<{ bookmarked: boolean }>>(`${BASE}/${questionId}/bookmark`, {})
    return r.data.data.bookmarked
  },
}
