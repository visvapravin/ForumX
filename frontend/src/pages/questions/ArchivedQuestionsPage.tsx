import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Archive, Sparkles } from 'lucide-react'
import { questionService } from '../../services/questionService'
import { QuestionCard } from '../../components/dashboard/QuestionCard'
import type { DashboardQuestion } from '../../types/dashboard'

const formatPostedAt = (createdAt: string): string => {
  const diff = Date.now() - new Date(createdAt).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export const ArchivedQuestionsPage = () => {
  const { data: archivedList = [], isLoading, refetch } = useQuery({
    queryKey: ['archivedQuestions'],
    queryFn: () => questionService.getArchivedQuestions(),
  })

  useEffect(() => {
    const handleUpdate = () => refetch()
    window.addEventListener('forumx_archive_updated', handleUpdate)
    return () => window.removeEventListener('forumx_archive_updated', handleUpdate)
  }, [refetch])

  const dashboardQuestions: DashboardQuestion[] = archivedList.map((q) => ({
    id: String(q.id),
    title: q.title,
    summary: q.description ?? '',
    tags: [],
    votes: q.voteCount ?? 0,
    answers: q.answerCount ?? 0,
    views: q.viewCount ?? 0,
    author: { name: q.authorName || q.authorUsername || 'Anonymous', username: q.authorUsername },
    postedAt: formatPostedAt(q.createdAt),
    archived: Boolean(q.archived),
  }))

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* ── Page Header ──────────────────────────────────────── */}
      <div className="mb-8 flex items-center justify-between border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-[#8b5cf6]/10 text-[#8b5cf6]">
            <Archive size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)]">Archived Questions</h1>
            <p className="text-[13px] font-medium text-[var(--text-muted)]">
              Questions you have archived. These are hidden from other users until you unarchive them.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)]">
          {archivedList.length} Archived
        </span>
      </div>

      {/* ── Questions List / Empty State ─────────────────────── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="size-8 animate-spin rounded-full border-3 border-[#8b5cf6] border-t-transparent" />
          <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">Loading your archived questions...</p>
        </div>
      ) : dashboardQuestions.length > 0 ? (
        <div className="space-y-4">
          {dashboardQuestions.map((q) => (
            <QuestionCard key={q.id} question={q} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] px-6 py-16 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-muted)] shadow-sm">
            <Sparkles size={26} />
          </div>
          <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">No archived questions</h3>
          <p className="mt-1.5 max-w-sm text-[13px] text-[var(--text-muted)]">
            Click the three-dots menu on any of your questions and select <strong>Archive</strong> to hide it from the public feed.
          </p>
        </div>
      )}
    </div>
  )
}
