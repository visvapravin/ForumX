import type { DashboardFeed, DashboardQuestion } from '../types/dashboard'
import { questionService } from './questionService'

const formatPostedAt = (createdAt: string): string => {
  const diff = Date.now() - new Date(createdAt).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export const dashboardService = {
  async getHomeFeed(): Promise<DashboardFeed> {
    try {
      const feed = await questionService.getFeed(0, 20)

      const questions: DashboardQuestion[] = feed.questions.map((q) => ({
        id: String(q.id),
        title: q.title,
        summary: q.description ?? '',
        tags: [],
        votes: q.voteCount,
        answers: q.answerCount,
        views: q.viewCount,
        author: { name: q.authorName || q.authorUsername, username: q.authorUsername },
        postedAt: formatPostedAt(q.createdAt),
        archived: q.archived,
        communityId: q.communityId,
        communityName: q.communityName,
      }))

      return {
        questions,
        stats: {
          totalQuestions: feed.totalQuestions,
          trendingTags: ['react', 'typescript', 'spring-boot', 'java', 'css'],
          topContributors: [],
          communityStats: {
            questions: feed.totalQuestions,
            answers: 0,
            members: 0,
          },
          recentActivity: questions.length
            ? questions.slice(0, 3).map((q) => `"${q.title}" — ${q.postedAt}`)
            : ['No recent activity yet'],
        },
      }
    } catch {
      // Fallback to empty state if API is unavailable
      return {
        questions: [],
        stats: {
          totalQuestions: 0,
          trendingTags: ['react', 'typescript', 'spring-boot'],
          topContributors: [],
          communityStats: { questions: 0, answers: 0, members: 0 },
          recentActivity: ['No recent activity yet'],
        },
      }
    }
  },
}
