export type DashboardAuthor = {
  name: string
  username?: string
  avatarUrl?: string
}

export type DashboardQuestion = {
  id: string
  title: string
  summary: string
  tags: string[]
  votes: number
  answers: number
  views: number
  author: DashboardAuthor
  postedAt: string
  archived?: boolean
  communityId?: number
  communityName?: string
  isCommunityAuthor?: boolean
}

export type DashboardStats = {
  totalQuestions: number
  trendingTags: string[]
  topContributors: DashboardAuthor[]
  communityStats: {
    questions: number
    answers: number
    members: number
  }
  recentActivity: string[]
}

export type DashboardFeed = {
  questions: DashboardQuestion[]
  stats: DashboardStats
}
