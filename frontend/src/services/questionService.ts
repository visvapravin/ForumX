import { apiClient } from './apiClient'

export type CreateQuestionPayload = { title: string; content?: string; description?: string }

export type QuestionResponse = {
  id: number
  title: string
  content?: string
  description?: string
  voteScore?: number
  voteCount?: number
  answerCount?: number
  viewCount?: number
  authorId?: number
  authorName?: string
  authorUsername?: string
  status?: string
  pinned?: boolean
  locked?: boolean
  createdAt: string
  updatedAt?: string
  archived?: boolean
}

export type SearchResultItem = {
  questionId: number
  title: string
  shortDescription?: string
  authorName?: string
  voteCount?: number
  answerCount?: number
  createdAt: string
}

export type SpringPage<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  last: boolean
  empty: boolean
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
  authorName?: string
  authorUsername?: string
  content?: string
  body?: string
  createdAt: string
}

export type VoteResponse = {
  voteScore?: number
  likeCount?: number
  dislikeCount?: number
  userVote?: 'UPVOTE' | 'DOWNVOTE' | 'LIKE' | 'DISLIKE' | null
}

export type InteractionState = {
  likeCount: number
  dislikeCount: number
  userVote: 'UPVOTE' | 'DOWNVOTE' | 'LIKE' | 'DISLIKE' | null
  bookmarked: boolean
  comments: CommentResponse[]
  viewCount?: number
}

const BASE = '/v1/questions'

const extractData = <T>(res: { data: any }): T => {
  if (res.data && typeof res.data === 'object' && 'data' in res.data && res.data.data !== undefined) {
    return res.data.data
  }
  return res.data
}

const mapQuestion = (q: any): QuestionResponse => {
  const contentVal = q.content || q.description || q.shortDescription || ''
  return {
    id: q.id || q.questionId,
    title: q.title || '',
    content: contentVal,
    description: contentVal,
    voteScore: q.voteScore ?? q.voteCount ?? 0,
    voteCount: q.voteScore ?? q.voteCount ?? 0,
    answerCount: q.answerCount ?? 0,
    viewCount: q.viewCount ?? 0,
    authorId: q.authorId,
    authorName: q.authorName || q.authorUsername || 'Anonymous',
    authorUsername: q.authorUsername || q.authorName || 'anonymous',
    status: q.status || 'OPEN',
    pinned: Boolean(q.pinned),
    locked: Boolean(q.locked),
    createdAt: q.createdAt || new Date().toISOString(),
    updatedAt: q.updatedAt,
    archived: q.status === 'ARCHIVED',
  }
}

export const questionService = {
  async createQuestion(payload: CreateQuestionPayload): Promise<QuestionResponse> {
    const content = (payload.content || payload.description || payload.title || '').trim()
    const r = await apiClient.post(BASE, {
      title: payload.title.trim(),
      content: content || payload.title.trim(),
    })
    const data = extractData<any>(r)
    return mapQuestion(data)
  },

  async getQuestion(id: number): Promise<QuestionResponse> {
    const r = await apiClient.get(`${BASE}/${id}`)
    const data = extractData<any>(r)
    return mapQuestion(data)
  },

  async getFeed(page = 0, size = 20): Promise<QuestionFeedResponse> {
    try {
      let r
      try {
        r = await apiClient.get('/v1/search', { params: { q: '%', page, size, sort: 'createdAt,desc' } })
      } catch {
        r = await apiClient.get('/v1/search', { params: { q: 'a', page, size, sort: 'createdAt,desc' } })
      }
      const pageData = extractData<SpringPage<SearchResultItem>>(r)
      const items = pageData.content || []

      const questions = items
        .map((item) => mapQuestion(item))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      return {
        questions,
        totalQuestions: pageData.totalElements ?? questions.length,
        page: pageData.number ?? page,
        size: pageData.size ?? size,
        hasMore: !(pageData.last ?? true),
      }
    } catch {
      return {
        questions: [],
        totalQuestions: 0,
        page,
        size,
        hasMore: false,
      }
    }
  },

  async recordView(questionId: number): Promise<void> {
    try {
      await apiClient.post(`${BASE}/${questionId}/view`, {})
    } catch {
      // Ignored if view count endpoint is not enabled
    }
  },

  async getQuestionScore(questionId: number): Promise<number> {
    try {
      const r = await apiClient.get(`/v1/questions/${questionId}/score`)
      const data = extractData<any>(r)
      return typeof data === 'number' ? data : Number(data?.score ?? 0)
    } catch {
      return 0
    }
  },

  async getInteractions(questionId: number): Promise<InteractionState> {
    try {
      const [scoreRes, bookmarkedRes, commentsRes] = await Promise.allSettled([
        this.getQuestionScore(questionId),
        this.isBookmarked(questionId),
        this.getComments(questionId),
      ])

      const score = scoreRes.status === 'fulfilled' ? scoreRes.value : 0
      const isBookmarked = bookmarkedRes.status === 'fulfilled' ? bookmarkedRes.value : false
      const comments = commentsRes.status === 'fulfilled' ? commentsRes.value : []

      return {
        likeCount: score,
        dislikeCount: 0,
        userVote: null,
        bookmarked: isBookmarked,
        comments,
      }
    } catch {
      return {
        likeCount: 0,
        dislikeCount: 0,
        userVote: null,
        bookmarked: false,
        comments: [],
      }
    }
  },

  async vote(questionId: number, voteType: 'UPVOTE' | 'DOWNVOTE' | 'LIKE' | 'DISLIKE'): Promise<VoteResponse> {
    const backendVoteType = voteType === 'LIKE' || voteType === 'UPVOTE' ? 'UPVOTE' : 'DOWNVOTE'
    const r = await apiClient.post(`/v1/questions/${questionId}/vote`, { voteType: backendVoteType })
    const data = extractData<any>(r)
    const newScore = Number(data.score ?? data.voteScore ?? 0)
    const isDeleted = Boolean(data.deleted)
    return {
      voteScore: newScore,
      likeCount: newScore,
      dislikeCount: 0,
      userVote: isDeleted ? null : backendVoteType,
    }
  },

  async getComments(questionId: number): Promise<CommentResponse[]> {
    try {
      const r = await apiClient.get(`/v1/questions/${questionId}/comments`)
      const raw = extractData<any>(r)
      const list = Array.isArray(raw) ? raw : raw.content || []
      return list.map((c: any) => ({
        id: c.id,
        authorName: c.authorName || c.authorUsername || 'Anonymous',
        authorUsername: c.authorUsername || c.authorName || 'anonymous',
        content: c.content || c.body || '',
        body: c.content || c.body || '',
        createdAt: c.createdAt || new Date().toISOString(),
      }))
    } catch {
      return []
    }
  },

  async addComment(questionId: number, body: string): Promise<CommentResponse> {
    const r = await apiClient.post(`/v1/questions/${questionId}/comments`, { content: body })
    const c = extractData<any>(r)
    return {
      id: c.id,
      authorName: c.authorName || c.authorUsername || 'Anonymous',
      authorUsername: c.authorUsername || c.authorName || 'anonymous',
      content: c.content || c.body || '',
      body: c.content || c.body || '',
      createdAt: c.createdAt || new Date().toISOString(),
    }
  },

  async updateQuestion(id: number, payload: CreateQuestionPayload): Promise<QuestionResponse> {
    const content = payload.content || payload.description || ''
    const r = await apiClient.put(`${BASE}/${id}`, {
      title: payload.title,
      content,
    })
    const data = extractData<any>(r)
    return mapQuestion(data)
  },

  async deleteQuestion(id: number): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`)
  },

  async toggleArchive(id: number): Promise<QuestionResponse> {
    const r = await apiClient.put(`${BASE}/${id}`)
    const data = extractData<any>(r)
    return mapQuestion(data)
  },

  async isBookmarked(questionId: number): Promise<boolean> {
    try {
      const r = await apiClient.get(`/v1/questions/${questionId}/bookmark`)
      return Boolean(extractData<any>(r))
    } catch {
      return false
    }
  },

  async toggleBookmark(questionId: number): Promise<boolean> {
    const r = await apiClient.post(`/v1/questions/${questionId}/bookmark`, {})
    const data = extractData<any>(r)
    return data ? Boolean(data.bookmarked ?? true) : true
  },

  async getSavedQuestions(): Promise<QuestionResponse[]> {
    try {
      const r = await apiClient.get('/v1/bookmarks')
      const raw = extractData<any>(r)
      const items = Array.isArray(raw) ? raw : raw.content || []
      return items.map((b: any) => mapQuestion(b.question || b))
    } catch {
      return []
    }
  },

  async getArchivedQuestions(): Promise<QuestionResponse[]> {
    try {
      const r = await apiClient.get('/v1/search', { params: { q: '' } })
      const pageData = extractData<SpringPage<SearchResultItem>>(r)
      const items = pageData.content || []
      return items.map((item) => mapQuestion(item)).filter((q) => q.archived)
    } catch {
      return []
    }
  },

  async updateComment(commentId: number, body: string): Promise<CommentResponse> {
    const r = await apiClient.put(`/v1/comments/${commentId}`, { content: body })
    const c = extractData<any>(r)
    return {
      id: c.id,
      authorName: c.authorName || c.authorUsername || 'Anonymous',
      authorUsername: c.authorUsername || c.authorName || 'anonymous',
      content: c.content || c.body || '',
      body: c.content || c.body || '',
      createdAt: c.createdAt || new Date().toISOString(),
    }
  },

  async deleteComment(commentId: number): Promise<void> {
    await apiClient.delete(`/v1/comments/${commentId}`)
  },
}
