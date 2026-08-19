import { apiClient } from './apiClient'
import type { CommentResponse, SpringPage } from './questionService'

export type AnswerResponse = {
  id: number
  questionId: number
  authorId?: number
  authorUsername?: string
  authorName?: string
  content: string
  createdAt: string
  updatedAt?: string
}

export type AnswerInteractionState = {
  score: number
  userVote: 'UPVOTE' | 'DOWNVOTE' | 'LIKE' | 'DISLIKE' | null
  comments: CommentResponse[]
}

const extractData = <T>(res: { data: any }): T => {
  if (res.data && typeof res.data === 'object' && 'data' in res.data && res.data.data !== undefined) {
    return res.data.data
  }
  return res.data
}

export const answerService = {
  async getAnswersForQuestion(questionId: number): Promise<AnswerResponse[]> {
    try {
      const r = await apiClient.get(`/v1/questions/${questionId}/answers`, { params: { size: 50 } })
      const pageData = extractData<SpringPage<any>>(r)
      const items = Array.isArray(pageData) ? pageData : pageData.content || []
      return items.map((a: any) => ({
        id: a.id,
        questionId: a.questionId || questionId,
        authorId: a.authorId,
        authorUsername: a.authorUsername || a.authorName || 'anonymous',
        authorName: a.authorName || a.authorUsername || 'Anonymous',
        content: a.content || '',
        createdAt: a.createdAt || new Date().toISOString(),
        updatedAt: a.updatedAt,
      }))
    } catch {
      return []
    }
  },

  async createAnswer(questionId: number, content: string): Promise<AnswerResponse> {
    const r = await apiClient.post(`/v1/questions/${questionId}/answers`, { content })
    const a = extractData<any>(r)
    return {
      id: a.id,
      questionId: a.questionId || questionId,
      authorId: a.authorId,
      authorUsername: a.authorUsername || a.authorName || 'anonymous',
      authorName: a.authorName || a.authorUsername || 'Anonymous',
      content: a.content || content,
      createdAt: a.createdAt || new Date().toISOString(),
      updatedAt: a.updatedAt,
    }
  },

  async updateAnswer(answerId: number, content: string): Promise<AnswerResponse> {
    const r = await apiClient.put(`/v1/answers/${answerId}`, { content })
    const a = extractData<any>(r)
    return {
      id: a.id,
      questionId: a.questionId,
      authorId: a.authorId,
      authorUsername: a.authorUsername || a.authorName || 'anonymous',
      authorName: a.authorName || a.authorUsername || 'Anonymous',
      content: a.content || content,
      createdAt: a.createdAt || new Date().toISOString(),
      updatedAt: a.updatedAt,
    }
  },

  async deleteAnswer(answerId: number): Promise<void> {
    await apiClient.delete(`/v1/answers/${answerId}`)
  },

  async getAnswerScore(answerId: number): Promise<number> {
    try {
      const r = await apiClient.get(`/v1/answers/${answerId}/score`)
      const data = extractData<any>(r)
      return typeof data === 'number' ? data : Number(data?.score ?? 0)
    } catch {
      return 0
    }
  },

  async getAnswerComments(answerId: number): Promise<CommentResponse[]> {
    try {
      const r = await apiClient.get(`/v1/answers/${answerId}/comments`)
      const raw = extractData<any>(r)
      const list = Array.isArray(raw) ? raw : raw.content || []
      return list.map((c: any) => ({
        id: c.id,
        authorName: c.authorUsername || c.authorName || 'Anonymous',
        authorUsername: c.authorUsername || c.authorName || 'anonymous',
        content: c.content || c.body || '',
        body: c.content || c.body || '',
        createdAt: c.createdAt || new Date().toISOString(),
      }))
    } catch {
      return []
    }
  },

  async addAnswerComment(answerId: number, body: string): Promise<CommentResponse> {
    const r = await apiClient.post(`/v1/answers/${answerId}/comments`, { content: body })
    const c = extractData<any>(r)
    return {
      id: c.id,
      authorName: c.authorUsername || c.authorName || 'Anonymous',
      authorUsername: c.authorUsername || c.authorName || 'anonymous',
      content: c.content || c.body || '',
      body: c.content || c.body || '',
      createdAt: c.createdAt || new Date().toISOString(),
    }
  },

  async voteAnswer(answerId: number, voteType: 'UPVOTE' | 'DOWNVOTE' | 'LIKE' | 'DISLIKE'): Promise<any> {
    const backendVoteType = voteType === 'LIKE' || voteType === 'UPVOTE' ? 'UPVOTE' : 'DOWNVOTE'
    const r = await apiClient.post(`/v1/answers/${answerId}/vote`, { voteType: backendVoteType })
    const data = extractData<any>(r)
    const newScore = Number(data.score ?? data.voteScore ?? 0)
    const isDeleted = Boolean(data.deleted)
    return {
      score: newScore,
      userVote: isDeleted ? null : backendVoteType,
    }
  },
}
