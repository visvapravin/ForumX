import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, Eye, Link2, MessageSquare, Pencil, SendHorizontal, ThumbsDown, ThumbsUp, Check, X, Trash2, AlertTriangle, MoreVertical, Archive, EyeOff, Flag } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { questionService } from '../../services/questionService'
import { UserAvatar } from '../../components/dashboard/UserAvatar'
import { routePaths } from '../../routes/routePaths'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'

const formatPostedAt = (createdAt: string) => {
  const diff = Date.now() - new Date(createdAt).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export const QuestionDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const qId = Number(id)

  // Refetch question after view is recorded to show updated count
  const { data: question, isLoading } = useQuery({
    queryKey: ['question', qId],
    queryFn: () => questionService.getQuestion(qId),
    enabled: !!id,
    staleTime: 0,
  })

  const [commentText, setCommentText] = useState('')
  const [copied, setCopied] = useState(false)

  // Options menu state
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const [isArchived, setIsArchived] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [isReported, setIsReported] = useState(false)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuOpen])

  useEffect(() => {
    if (question?.archived !== undefined) {
      setIsArchived(Boolean(question.archived))
    }
  }, [question?.archived])

  const archiveMutation = useMutation({
    mutationFn: () => questionService.toggleArchive(qId),
    onSuccess: (updated) => {
      setIsArchived(updated.archived)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['archivedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['savedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['question', qId] })
    },
  })

  // Parse text vs embedded image from description
  const parseDescription = (raw: string) => {
    const imageRegex = /!\[.*?\]\((.*?)\)/
    const match = imageRegex.exec(raw)
    const imageUrl = match ? match[1] : null
    const text = raw.replace(/!\[.*?\]\((.*?)\)/g, '').trim()
    return { text, imageUrl }
  }

  // Edit question state
  const [isEditingQuestion, setIsEditingQuestion] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editImage, setEditImage] = useState<string | null>(null)

  // Edit comment state
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(null)

  // Record view once per user per question (localStorage persists across refreshes)
  useEffect(() => {
    if (!id) return
    const key = `forumx_viewed_${qId}`
    if (localStorage.getItem(key)) return // already viewed
    localStorage.setItem(key, '1')
    questionService.recordView(qId).catch(() => { /* ignore */ })
    queryClient.invalidateQueries({ queryKey: ['questions', 'feed'] })
  }, [qId])



  const { data: state } = useQuery({
    queryKey: ['interactions', qId],
    queryFn: () => questionService.getInteractions(qId),
    enabled: !!id,
    staleTime: 0,
  })

  const updateQuestionMutation = useMutation({
    mutationFn: () => {
      let finalDescription = editDescription.trim()
      if (editImage) {
        finalDescription = finalDescription
          ? `${finalDescription}\n\n![Uploaded Image](${editImage})`
          : `![Uploaded Image](${editImage})`
      }
      return questionService.updateQuestion(qId, { title: editTitle, description: finalDescription || undefined })
    },
    onSuccess: (updated) => {
      setIsEditingQuestion(false)
      queryClient.setQueryData(['question', qId], updated)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['communityQuestions'] })
    },
  })

  const deleteQuestionMutation = useMutation({
    mutationFn: () => questionService.deleteQuestion(qId),
    onSuccess: () => {
      setShowDeleteConfirm(false)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['communityQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['savedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['archivedQuestions'] })
      queryClient.refetchQueries({ queryKey: ['questions'] })
      navigate(routePaths.dashboard)
    },
    onError: (err) => {
      console.error('Failed to delete question:', err)
      setShowDeleteConfirm(false)
      navigate(routePaths.dashboard)
    },
  })

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, body }: { commentId: number; body: string }) =>
      questionService.updateComment(commentId, body),
    onSuccess: (updatedComment) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({
        ...old,
        comments: (old?.comments ?? []).map((c: any) => (c.id === updatedComment.id ? updatedComment : c)),
      }))
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      queryClient.refetchQueries({ queryKey: ['interactions', qId] })
      setEditingCommentId(null)
      setEditCommentText('')
    },
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: number) => questionService.deleteComment(commentId),
    onSuccess: (_, commentId) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({
        ...old,
        comments: (old?.comments ?? []).filter((c: any) => c.id !== commentId),
      }))
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      queryClient.refetchQueries({ queryKey: ['interactions', qId] })
      if (editingCommentId === commentId) {
        setEditingCommentId(null)
        setEditCommentText('')
      }
    },
  })

  const [localVoteCount, setLocalVoteCount] = useState<number | null>(null)
  const [localUserVote, setLocalUserVote] = useState<'LIKE' | 'DISLIKE' | null>(null)
  const [localBookmarked, setLocalBookmarked] = useState<boolean | null>(null)

  const voteMutation = useMutation({
    mutationFn: (voteType: 'LIKE' | 'DISLIKE') => questionService.vote(qId, voteType),
    onSuccess: (data) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({ ...old, ...data }))
      if (typeof data.voteCount === 'number') setLocalVoteCount(data.voteCount)
      if (data.userVote !== undefined) setLocalUserVote(data.userVote)
    },
    onError: () => {
      setLocalVoteCount(null)
      setLocalUserVote(null)
    },
  })

  const bookmarkMutation = useMutation({
    mutationFn: () => questionService.toggleBookmark(qId),
    onSuccess: (bookmarked) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({ ...old, bookmarked }))
      setLocalBookmarked(bookmarked)
      queryClient.invalidateQueries({ queryKey: ['savedQuestions'] })
    },
    onError: () => {
      setLocalBookmarked(null)
    },
  })

  const handleVote = (voteType: 'LIKE' | 'DISLIKE') => {
    const currentVote = userVote
    const currentCount = likeCount

    if (voteType === 'LIKE') {
      if (currentVote === 'LIKE') {
        setLocalUserVote(null)
        setLocalVoteCount(Math.max(0, currentCount - 1))
      } else if (currentVote === 'DISLIKE') {
        setLocalUserVote('LIKE')
        setLocalVoteCount(currentCount + 2)
      } else {
        setLocalUserVote('LIKE')
        setLocalVoteCount(currentCount + 1)
      }
    } else {
      if (currentVote === 'DISLIKE') {
        setLocalUserVote(null)
        setLocalVoteCount(currentCount)
      } else if (currentVote === 'LIKE') {
        setLocalUserVote('DISLIKE')
        setLocalVoteCount(Math.max(0, currentCount - 1))
      } else {
        setLocalUserVote('DISLIKE')
        setLocalVoteCount(currentCount)
      }
    }

    voteMutation.mutate(voteType)
  }

  const handleBookmark = () => {
    const nextState = !bookmarked
    setLocalBookmarked(nextState)
    bookmarkMutation.mutate()
  }

  const commentMutation = useMutation({
    mutationFn: (body: string) => questionService.addComment(qId, body),
    onSuccess: (newComment) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({
        ...old, comments: [...(old?.comments ?? []), newComment],
      }))
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      setCommentText('')
    },
  })

  const likeCount    = localVoteCount ?? state?.likeCount ?? question?.voteCount ?? 0
  const dislikeCount = state?.dislikeCount ?? 0
  const userVote     = localUserVote ?? state?.userVote ?? null
  const bookmarked   = localBookmarked ?? state?.bookmarked ?? false
  const comments     = state?.comments     ?? []

  const handleShare = async () => {
    try { await navigator.clipboard.writeText(window.location.href) } catch { /* ignore */ }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  if (isLoading) return (
    <div className="mx-auto max-w-[780px] px-4 py-8 space-y-4">
      {[1, 2].map(i => (
        <div key={i} className="h-24 animate-pulse rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)]" />
      ))}
    </div>
  )

  if (!question) return (
    <div className="mx-auto max-w-[780px] px-4 py-8 text-center text-[var(--text-muted)]">
      <p>Question not found.</p>
      <button className="mt-4 text-[#2563eb] underline" onClick={() => navigate(-1)} type="button">Go back</button>
    </div>
  )

  const authorName = question.authorName || question.authorUsername

  return (
    <div className="mx-auto max-w-[780px] px-4 pb-16">

      {/* Back */}
      <button
        className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
        type="button" onClick={() => navigate(routePaths.dashboard)}
      >
        <ArrowLeft size={16} /> Back to Home Feed
      </button>

      {/* Question card */}
      <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-card)] px-8 py-7">
        {isEditingQuestion ? (
          <div className="rounded-[16px] border border-[#2563eb]/30 bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#2563eb]">Edit Question</span>
            </div>
            <input
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-[18px] font-bold text-[var(--text-primary)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Question title..."
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <textarea
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-[14px] leading-relaxed text-[var(--text-primary)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 resize-none"
              placeholder="Question description..."
              rows={4}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
            {editImage ? (
              <div className="relative inline-block overflow-hidden rounded-xl border border-[var(--border-color)]">
                <img src={editImage} alt="Attached" className="max-h-48 rounded-xl object-cover" />
                <button
                  type="button"
                  onClick={() => setEditImage(null)}
                  className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                  title="Remove image"
                >
                  <X size={12} />
                </button>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <button
                  className="flex items-center gap-1.5 rounded-[10px] bg-[#2563eb] px-4 py-2 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#1d4ed8] disabled:opacity-40"
                  disabled={!editTitle.trim() || updateQuestionMutation.isPending}
                  type="button"
                  onClick={() => updateQuestionMutation.mutate()}
                >
                  <Check size={14} /> Save Question
                </button>
                <button
                  className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-[13px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
                  type="button"
                  onClick={() => setIsEditingQuestion(false)}
                >
                  <X size={14} /> Cancel
                </button>
              </div>
              <button
                className="flex items-center gap-1.5 rounded-[10px] border border-[#ef4444]/30 bg-[#fef2f2] px-4 py-2 text-[13px] font-bold text-[#ef4444] transition hover:bg-[#ef4444] hover:text-white"
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-[22px] font-bold leading-[1.3] text-[var(--text-primary)]">{question.title}</h1>
              {(() => {
                if (question?.archived) return true
                const rawUser = user || tokenStorage.getUser()
                if (!rawUser) return false

                if (rawUser.roles?.some((r: string) => r.toUpperCase().includes('MODERATOR') || r.toUpperCase().includes('ADMIN'))) return true

                const qUsername = (question?.authorUsername || '').trim().toLowerCase()
                const qName = (authorName || '').trim().toLowerCase()

                const myUsername = (rawUser.username || '').trim().toLowerCase()
                const myDisplayName = (rawUser.displayName || '').trim().toLowerCase()
                const myFullName = `${rawUser.firstName || ''} ${rawUser.lastName || ''}`.trim().toLowerCase()
                const myEmailPrefix = (rawUser.email || '').split('@')[0].trim().toLowerCase()

                if (qUsername && myUsername && qUsername === myUsername) return true

                if (qName) {
                  if (myDisplayName && (qName === myDisplayName || myDisplayName.includes(qName) || qName.includes(myDisplayName))) return true
                  if (myFullName && (qName === myFullName || myFullName.includes(qName) || qName.includes(myFullName))) return true
                  if (myUsername && qName === myUsername) return true
                  if (myEmailPrefix && qName === myEmailPrefix) return true
                }

                return false
              })() ? (
                <div className="relative shrink-0" ref={menuRef}>
                  <button
                    aria-expanded={menuOpen}
                    aria-label="Question options"
                    className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                    title="Options"
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                  >
                    <MoreVertical size={18} />
                  </button>

                  {menuOpen ? (
                    <div className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                        type="button"
                        onClick={() => {
                          const parsed = parseDescription(question.description || '')
                          setEditTitle(question.title)
                          setEditDescription(parsed.text)
                          setEditImage(parsed.imageUrl)
                          setIsEditingQuestion(true)
                          setMenuOpen(false)
                        }}
                      >
                        <Pencil className="text-[#2563eb]" size={14} /> Edit
                      </button>
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                        type="button"
                        onClick={() => {
                          archiveMutation.mutate()
                          setMenuOpen(false)
                        }}
                      >
                        <Archive className="text-[#8b5cf6]" size={14} />
                        {isArchived ? 'Unarchive' : 'Archive'}
                      </button>
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                        type="button"
                        onClick={() => {
                          handleBookmark()
                          setMenuOpen(false)
                        }}
                      >
                        <Bookmark className={bookmarked ? 'fill-current text-[#eab308]' : 'text-[#eab308]'} size={14} />
                        {bookmarked ? 'Unsave' : 'Save'}
                      </button>
                      <div className="my-1 border-t border-[var(--border-color)]" />
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-bold text-[#ef4444] transition hover:bg-[#fef2f2]"
                        type="button"
                        onClick={() => {
                          setShowDeleteConfirm(true)
                          setMenuOpen(false)
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="relative shrink-0" ref={menuRef}>
                  <button
                    aria-expanded={menuOpen}
                    aria-label="Question options"
                    className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                    title="Options"
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                  >
                    <MoreVertical size={18} />
                  </button>

                  {menuOpen ? (
                    <div className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                        type="button"
                        onClick={() => {
                          setIsHidden(true)
                          setMenuOpen(false)
                        }}
                      >
                        <EyeOff className="text-[var(--text-secondary)]" size={14} /> Not Interested
                      </button>
                      <button
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[#ef4444] transition hover:bg-[#fef2f2]"
                        type="button"
                        onClick={() => {
                          setIsReported(true)
                          setMenuOpen(false)
                        }}
                      >
                        <Flag size={14} /> Report
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {isReported ? (
              <div className="mt-3 rounded-xl bg-[#fef2f2] p-2.5 text-center text-[12px] font-semibold text-[#ef4444]">
                Question reported to moderators. Thank you for keeping ForumX safe!
              </div>
            ) : null}

            <div className="mt-3 flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
              <span className="font-semibold text-[#2563eb]">
                {question.isCommunityAuthor ? 'Author' : authorName}
              </span>
              <span>·</span>
              <span>{formatPostedAt(question.createdAt)}</span>
              <span>·</span>
              <span className="flex items-center gap-1"><Eye size={13} /> {question.viewCount} views</span>
            </div>

            {question.description ? (() => {
              const { text, imageUrl } = parseDescription(question.description)
              return (
                <div className="mt-5 space-y-4">
                  {text ? (
                    <div className="rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-5 py-4 text-[14px] leading-[1.75] text-[var(--text-primary)] whitespace-pre-wrap">
                      {text}
                    </div>
                  ) : null}
                  {imageUrl ? (
                    <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] max-w-2xl">
                      <img src={imageUrl} alt="Question Attachment" className="max-h-[500px] w-full object-contain bg-black/5 rounded-2xl" />
                    </div>
                  ) : null}
                </div>
              )
            })() : null}
          </>
        )}

        {/* Action bar */}
        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-color)] pt-4">
          <div className="flex items-center gap-[2px]">
            <button
              className={['flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-95',
                userVote === 'LIKE' ? 'bg-[#eff6ff] text-[#2563eb]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#2563eb]'].join(' ')}
              type="button" onClick={() => handleVote('LIKE')}
            >
              <ThumbsUp size={14} strokeWidth={userVote === 'LIKE' ? 2.5 : 1.8} fill={userVote === 'LIKE' ? 'currentColor' : 'none'} />
              {likeCount}
            </button>
            <button
              className={['flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition active:scale-95',
                userVote === 'DISLIKE' ? 'bg-[#fef2f2] text-[#ef4444]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#ef4444]'].join(' ')}
              type="button" onClick={() => handleVote('DISLIKE')}
            >
              <ThumbsDown size={14} strokeWidth={userVote === 'DISLIKE' ? 2.5 : 1.8} fill={userVote === 'DISLIKE' ? 'currentColor' : 'none'} />
              {dislikeCount}
            </button>
            <span className="flex items-center gap-1 px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)]">
              <MessageSquare size={14} strokeWidth={1.8} /> {comments.length}
            </span>
            <button
              className={['flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition',
                copied ? 'bg-[#dcfce7] text-[#16a34a]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'].join(' ')}
              type="button" onClick={handleShare}
            >
              <Link2 size={13} /> {copied ? 'Copied!' : 'Share'}
            </button>
          </div>
        </div>
      </div>

      {/* Comments */}
      <div className="mt-6">
        <h2 className="mb-4 text-[15px] font-bold text-[var(--text-primary)]">
          Comments {comments.length > 0 ? `(${comments.length})` : ''}
        </h2>

        {/* Comment input */}
        <div className="flex items-center gap-3">
          <input
            className="flex-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            placeholder="Write a comment..."
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') commentMutation.mutate(commentText) }}
          />
          <button
            aria-label="Post comment"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white transition hover:bg-[#1d4ed8] disabled:opacity-40"
            disabled={!commentText.trim() || commentMutation.isPending}
            type="button"
            onClick={() => commentMutation.mutate(commentText)}
          >
            <SendHorizontal size={17} />
          </button>
        </div>

        {/* Comment list */}
        {comments.length > 0 ? (
          <div className="mt-4 space-y-3">
            {comments.map((c) => {
              const isCommentAuthor = (() => {
                const rawUser = user || tokenStorage.getUser()
                if (!rawUser) return Boolean(localStorage.getItem('forumx.accessToken') || sessionStorage.getItem('forumx.accessToken'))
                const uName = (rawUser.username || '').trim().toLowerCase()
                const dName = (rawUser.displayName || '').trim().toLowerCase()
                const fullName = `${rawUser.firstName || ''} ${rawUser.lastName || ''}`.trim().toLowerCase()
                const emailPrefix = (rawUser.email || '').split('@')[0].trim().toLowerCase()
                const cAuthor = (c.authorName || c.authorUsername || '').trim().toLowerCase()

                if (!cAuthor) return true
                if (uName && (cAuthor.includes(uName) || uName.includes(cAuthor))) return true
                if (dName && (cAuthor.includes(dName) || dName.includes(cAuthor))) return true
                if (fullName && (cAuthor.includes(fullName) || fullName.includes(cAuthor))) return true
                if (emailPrefix && (cAuthor.includes(emailPrefix) || emailPrefix.includes(cAuthor))) return true
                if (rawUser.roles?.some((r: string) => r.toUpperCase().includes('MODERATOR') || r.toUpperCase().includes('ADMIN'))) return true

                return false
              })()

              const isQuestionAuthor = (() => {
                if (!question) return false
                const rawUser = user || tokenStorage.getUser()
                if (!rawUser) return Boolean(localStorage.getItem('forumx.accessToken') || sessionStorage.getItem('forumx.accessToken'))
                const uName = (rawUser.username || '').trim().toLowerCase()
                const dName = (rawUser.displayName || '').trim().toLowerCase()
                const fullName = `${rawUser.firstName || ''} ${rawUser.lastName || ''}`.trim().toLowerCase()
                const emailPrefix = (rawUser.email || '').split('@')[0].trim().toLowerCase()
                const qAuthor = (question.author?.name || '').trim().toLowerCase()

                if (!qAuthor) return true
                if (uName && (qAuthor.includes(uName) || uName.includes(qAuthor))) return true
                if (dName && (qAuthor.includes(dName) || dName.includes(qAuthor))) return true
                if (fullName && (qAuthor.includes(fullName) || fullName.includes(qAuthor))) return true
                if (emailPrefix && (qAuthor.includes(emailPrefix) || emailPrefix.includes(qAuthor))) return true
                if (rawUser.roles?.some((r: string) => r.toUpperCase().includes('MODERATOR') || r.toUpperCase().includes('ADMIN'))) return true

                return false
              })()

              const canDeleteComment = isCommentAuthor || isQuestionAuthor
              const isEditingThisComment = editingCommentId === c.id

              return (
                <div key={c.id} className="flex gap-3 rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3">
                  <UserAvatar name={c.authorName || c.authorUsername} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#2563eb]">{c.authorName || c.authorUsername}</span>
                        <span className="text-[var(--text-muted)]">· {formatPostedAt(c.createdAt)}</span>
                      </div>
                      {!isEditingThisComment && (isCommentAuthor || canDeleteComment) ? (
                        <div className="flex items-center gap-1">
                          {isCommentAuthor ? (
                            <button
                              aria-label="Edit comment"
                              className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#2563eb] transition"
                              title="Edit comment"
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c.id)
                                setEditCommentText(c.body)
                              }}
                            >
                              <Pencil size={12} />
                            </button>
                          ) : null}
                          {canDeleteComment ? (
                            <button
                              aria-label="Delete comment"
                              className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#ef4444] transition"
                              title="Delete comment"
                              type="button"
                              onClick={() => setDeletingCommentId(c.id)}
                            >
                              <Trash2 size={12} />
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {isEditingThisComment ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          autoFocus
                          className="flex-1 rounded-lg border border-[#2563eb] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] outline-none"
                          type="text"
                          value={editCommentText}
                          onChange={(e) => setEditCommentText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') updateCommentMutation.mutate({ commentId: c.id, body: editCommentText })
                          }}
                        />
                        <button
                          className="flex items-center gap-1 rounded-lg bg-[#2563eb] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#1d4ed8]"
                          disabled={!editCommentText.trim() || updateCommentMutation.isPending}
                          type="button"
                          onClick={() => updateCommentMutation.mutate({ commentId: c.id, body: editCommentText })}
                        >
                          <Check size={12} /> Save
                        </button>
                        <button
                          className="flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                          type="button"
                          onClick={() => setEditingCommentId(null)}
                        >
                          <X size={12} /> Cancel
                        </button>
                        <button
                          className="flex items-center gap-1 rounded-lg border border-[#ef4444]/30 bg-[#fef2f2] px-3 py-1.5 text-[12px] font-bold text-[#ef4444] hover:bg-[#ef4444] hover:text-white transition"
                          type="button"
                          onClick={() => setDeletingCommentId(c.id)}
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-[13px] text-[var(--text-primary)]">{c.body}</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="mt-6 text-center text-[13px] text-[var(--text-muted)]">No comments yet. Be the first to comment!</p>
        )}
      </div>

      {/* ── Custom Comment Delete Confirmation Modal ────────────────────── */}
      {deletingCommentId !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#fef2f2] text-[#ef4444]">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-[var(--text-primary)]">Delete Comment?</h3>
                <p className="text-[12px] text-[var(--text-secondary)]">This comment will be permanently removed.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
              <button
                className="rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                type="button"
                onClick={() => setDeletingCommentId(null)}
              >
                Cancel
              </button>
              <button
                className="flex items-center gap-1.5 rounded-[12px] bg-[#ef4444] px-4.5 py-2 text-[13px] font-bold text-white shadow-lg shadow-[#ef4444]/25 transition hover:bg-[#dc2626] disabled:opacity-50"
                disabled={deleteCommentMutation.isPending}
                type="button"
                onClick={() => {
                  deleteCommentMutation.mutate(deletingCommentId)
                  setDeletingCommentId(null)
                }}
              >
                <Trash2 size={14} />
                {deleteCommentMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
