import { useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Users, Check, Plus, MessageSquarePlus, Sparkles, Image as ImageIcon, X, Clock, Lock, MessageCircle } from 'lucide-react'
import { communityService } from '../../services/communityService'
import { questionService } from '../../services/questionService'
import { QuestionCard } from '../../components/dashboard/QuestionCard'
import { UserAvatar } from '../../components/dashboard/UserAvatar'
import { CommunityLiveChatModal } from '../../components/communities/CommunityLiveChatModal'
import { useAuthStore } from '../../store/authStore'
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

export const CommunityDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const communityId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.user)

  const { data: community, isLoading: isCommunityLoading } = useQuery({
    queryKey: ['community', communityId],
    queryFn: () => communityService.getCommunity(communityId),
    enabled: Boolean(communityId),
  })

  const { data: questionsList = [], isLoading: isQuestionsLoading } = useQuery({
    queryKey: ['communityQuestions', communityId],
    queryFn: () => communityService.getCommunityQuestions(communityId),
    enabled: Boolean(communityId),
  })

  const isAuthor = Boolean(
    community?.isAuthor ||
    (currentUser?.userId && community?.creatorId && Number(currentUser.userId) === Number(community.creatorId))
  )

  const { data: joinRequests = [] } = useQuery({
    queryKey: ['communityJoinRequests', communityId],
    queryFn: () => communityService.getJoinRequests(communityId),
    enabled: Boolean(communityId && isAuthor && community?.type === 'PRIVATE'),
  })

  const approveMutation = useMutation({
    mutationFn: (requestId: number) => communityService.approveJoinRequest(communityId, requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community', communityId] })
      queryClient.invalidateQueries({ queryKey: ['communityJoinRequests', communityId] })
      queryClient.invalidateQueries({ queryKey: ['communityQuestions', communityId] })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: (requestId: number) => communityService.rejectJoinRequest(communityId, requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communityJoinRequests', communityId] })
    },
  })

  const [showPostBox, setShowPostBox] = useState(false)
  const [showLiveChat, setShowLiveChat] = useState(false)
  const [postTitle, setPostTitle] = useState('')
  const [postDescription, setPostDescription] = useState('')
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const MAX = 600
      let { width, height } = img
      if (width > MAX) {
        height = Math.round((height * MAX) / width)
        width = MAX
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, width, height)
      const compressed = canvas.toDataURL('image/jpeg', 0.7)
      setSelectedImage(compressed)
    }
    img.src = objectUrl
  }

  const toggleJoinMutation = useMutation({
    mutationFn: () => communityService.toggleJoin(communityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community', communityId] })
      queryClient.invalidateQueries({ queryKey: ['communities'] })
      queryClient.refetchQueries({ queryKey: ['community', communityId] })
    },
  })

  const postQuestionMutation = useMutation({
    mutationFn: () => {
      let finalDescription = postDescription.trim()
      if (selectedImage) {
        finalDescription = finalDescription
          ? `${finalDescription}\n\n![Uploaded Image](${selectedImage})`
          : `![Uploaded Image](${selectedImage})`
      }
      return questionService.createQuestion({
        title: postTitle.trim(),
        description: finalDescription || undefined,
        communityId,
      })
    },
    onSuccess: (created) => {
      setPostTitle('')
      setPostDescription('')
      setSelectedImage(null)
      setShowPostBox(false)
      queryClient.invalidateQueries({ queryKey: ['communityQuestions', communityId] })
      queryClient.invalidateQueries({ queryKey: ['questions', 'feed'] })
      if (created?.id) {
        navigate(`/questions/${created.id}`)
      }
    },
  })

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!postTitle.trim()) return
    postQuestionMutation.mutate()
  }

  const dashboardQuestions: DashboardQuestion[] = questionsList.map((q) => ({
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
    communityId,
    communityName: community?.name,
    isCommunityAuthor: Boolean((q as any).isCommunityAuthor || community?.isAuthor),
  }))

  if (isCommunityLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="size-8 animate-spin rounded-full border-3 border-[#2563eb] border-t-transparent" />
        <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">Loading community details...</p>
      </div>
    )
  }

  if (!community) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Community not found</h2>
        <button
          className="mt-4 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white"
          type="button"
          onClick={() => navigate('/communities')}
        >
          Back to Communities
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      
      {/* Back button */}
      <button
        className="mb-4 inline-flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
        type="button"
        onClick={() => navigate('/communities')}
      >
        <ArrowLeft size={14} /> Back to Communities
      </button>

      {/* ── Community Hero Header ─────────────────────────────────────── */}
      <div className="overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm">
        <div className={`h-32 w-full bg-gradient-to-r ${community.bannerColor || 'from-[#3b82f6] to-[#60a5fa]'} relative p-6 flex justify-between items-start`}>
          <span className="rounded-full bg-black/25 backdrop-blur-md px-3 py-1 text-xs font-bold text-white border border-white/20">
            {community.category}
          </span>
          {isAuthor ? (
            <span className="flex items-center gap-1.5 rounded-full bg-[#3b82f6] px-3.5 py-1.5 text-xs font-bold text-white shadow-md">
              👑 Author
            </span>
          ) : community.joined ? (
            <span className="flex items-center gap-1.5 rounded-full bg-[#22c55e] px-3.5 py-1.5 text-xs font-bold text-white shadow-md">
              <Check size={14} strokeWidth={3} /> Member
            </span>
          ) : null}
        </div>

        <div className="relative px-6 pb-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
            <div className="flex items-end gap-4">
              <div className="flex size-20 items-center justify-center rounded-3xl border-4 border-[var(--bg-surface)] bg-[var(--bg-card)] text-4xl shadow-lg">
                {community.icon || '⚡'}
              </div>
              <div className="pb-1">
                <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)]">{community.name}</h1>
                <p className="text-xs font-bold text-[#2563eb] flex items-center gap-1 mt-0.5">
                  <Users size={14} /> {community.membersCount.toLocaleString()} members
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                className="flex h-10 items-center gap-2 rounded-2xl border border-[#2563eb]/30 bg-[#2563eb]/10 px-4 text-xs font-bold text-[#2563eb] transition hover:bg-[#2563eb]/20"
                type="button"
                onClick={() => setShowLiveChat(true)}
                title="Live Chat"
              >
                <MessageCircle size={16} />
                <span>Live Chat</span>
              </button>

              <button
                className="flex h-10 items-center gap-2 rounded-2xl bg-[#2563eb] px-5 text-xs font-bold text-white shadow-md shadow-[#2563eb]/20 hover:bg-[#1d4ed8] transition"
                type="button"
                onClick={() => setShowPostBox((v) => !v)}
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>Post in Community</span>
              </button>

              {isAuthor ? (
                <span className="flex h-10 items-center gap-2 rounded-2xl bg-[#3b82f6]/10 border border-[#3b82f6]/30 px-5 text-xs font-bold text-[#3b82f6]">
                  👑 Author
                </span>
              ) : (
                <button
                  className={[
                    'flex h-10 items-center gap-1.5 rounded-2xl px-5 text-xs font-bold transition-all duration-200',
                    community.joined
                      ? 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[#ef4444]/10 hover:border-[#ef4444]/30 hover:text-[#ef4444]'
                      : community.pendingApproval
                        ? 'bg-[#eab308]/10 text-[#eab308] border border-[#eab308]/30 hover:bg-[#eab308]/20'
                        : 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]',
                  ].join(' ')}
                  type="button"
                  onClick={() => toggleJoinMutation.mutate()}
                >
                  {community.joined ? (
                    'Leave'
                  ) : community.pendingApproval ? (
                    'Requested'
                  ) : community.type === 'PRIVATE' ? (
                    'Request to Join'
                  ) : (
                    'Join'
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-4">
            {community.description}
          </p>
        </div>
      </div>

      {/* ── Pending Join Requests Panel (Author Only) ──────────────── */}
      {isAuthor && community.type === 'PRIVATE' ? (
        <div className="mt-6 rounded-3xl border border-[#eab308]/30 bg-[var(--bg-surface)] p-5 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-xl bg-[#eab308]/10 text-[#eab308]">
                <Clock size={16} />
              </span>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Pending Member Join Requests</h3>
            </div>
            <span className="rounded-full bg-[#eab308]/10 px-3 py-1 text-xs font-bold text-[#eab308] border border-[#eab308]/30">
              {joinRequests.length} Pending
            </span>
          </div>

          {joinRequests.length > 0 ? (
            <div className="space-y-3">
              {joinRequests.map((req) => (
                <div key={req.id} className="flex items-center justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={req.userName} size="md" />
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{req.userName}</div>
                      {req.userUsername ? (
                        <div className="text-[11px] font-medium text-[var(--text-muted)]">@{req.userUsername}</div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate(req.id)}
                      className="flex items-center gap-1 rounded-xl bg-[#22c55e] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#16a34a] disabled:opacity-50"
                    >
                      <Check size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={rejectMutation.isPending}
                      onClick={() => rejectMutation.mutate(req.id)}
                      className="flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[#ef4444] transition hover:bg-[#ef4444]/10"
                    >
                      <X size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-medium text-[var(--text-muted)]">No pending join requests for this community.</p>
          )}
        </div>
      ) : null}

      {/* ── Inline Post Form ────────────────────────────────────────── */}
      {showPostBox ? (
        <form className="mt-6 rounded-3xl border border-[#2563eb]/30 bg-[var(--bg-surface)] p-5 shadow-lg animate-in fade-in zoom-in-95 duration-150" onSubmit={handlePostSubmit}>
          <div className="flex items-center gap-2 mb-3 text-[#2563eb]">
            <MessageSquarePlus size={18} />
            <h3 className="text-sm font-bold">Post a Question in {community.name}</h3>
          </div>

          <input
            required
            className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[#2563eb]"
            placeholder="Question title..."
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
          />

          <textarea
            className="mt-3 w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 text-xs font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[#2563eb] resize-none h-28"
            placeholder="Provide context, details, or code snippets for the community..."
            value={postDescription}
            onChange={(e) => setPostDescription(e.target.value)}
          />

          {/* Image Preview */}
          {selectedImage ? (
            <div className="relative mt-3 inline-block overflow-hidden rounded-2xl border border-[var(--border-color)]">
              <img src={selectedImage} alt="Attachment Preview" className="max-h-48 rounded-2xl object-cover" />
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-black"
                title="Remove image"
              >
                <X size={14} />
              </button>
            </div>
          ) : null}

          {/* Form Actions */}
          <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[#2563eb] hover:text-[#2563eb]"
              >
                <ImageIcon size={15} />
                <span>Add Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageSelect}
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                className="rounded-xl px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition"
                type="button"
                onClick={() => {
                  setShowPostBox(false)
                  setSelectedImage(null)
                }}
              >
                Cancel
              </button>
              <button
                disabled={postQuestionMutation.isPending}
                className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-bold text-white shadow-md shadow-[#2563eb]/20 hover:bg-[#1d4ed8] transition disabled:opacity-50"
                type="submit"
              >
                {postQuestionMutation.isPending ? 'Posting...' : 'Post Question'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* ── Community Posts Feed / Private Lock Banner ────────────────── */}
      {community.type === 'PRIVATE' && !community.joined && !isAuthor ? (
        <div className="mt-8 rounded-3xl border border-[#eab308]/30 bg-[#eab308]/5 p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#eab308]/10 text-[#eab308] mb-4">
            <Lock size={28} />
          </div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">This Community is Private</h3>
          <p className="mt-2 text-xs font-medium text-[var(--text-secondary)] max-w-md mx-auto">
            Discussions and questions in <strong>{community.name}</strong> are restricted to approved members. Click below to request join approval from the community author.
          </p>
          <button
            type="button"
            onClick={() => toggleJoinMutation.mutate()}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#2563eb] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-[#2563eb]/20 hover:bg-[#1d4ed8] transition"
          >
            {community.pendingApproval ? 'Pending Author Approval' : 'Request to Join'}
          </button>
        </div>
      ) : (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">Community Posts</h2>
            <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)]">
              {questionsList.length} Questions
            </span>
          </div>

          {isQuestionsLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="size-7 animate-spin rounded-full border-3 border-[#2563eb] border-t-transparent" />
              <p className="mt-3 text-xs font-medium text-[var(--text-muted)]">Loading community posts...</p>
            </div>
          ) : dashboardQuestions.length > 0 ? (
            <div className="space-y-4">
              {dashboardQuestions.map((q) => (
                <QuestionCard key={q.id} question={q} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] px-6 py-14 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-muted)] shadow-sm">
                <Sparkles size={26} />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">No posts in this community yet</h3>
              <p className="mt-1.5 max-w-sm text-xs text-[var(--text-muted)]">
                Be the first member to ask a question or share knowledge in <strong>{community.name}</strong>!
              </p>
              <button
                className="mt-4 rounded-2xl bg-[#2563eb] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#2563eb]/20 hover:bg-[#1d4ed8] transition"
                type="button"
                onClick={() => setShowPostBox(true)}
              >
                Post First Question
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Community Live Chat Modal ─────────────────────────────── */}
      <CommunityLiveChatModal
        community={community}
        isOpen={showLiveChat}
        onClose={() => setShowLiveChat(false)}
        onJoinClick={() => toggleJoinMutation.mutate()}
      />
    </div>
  )
}
