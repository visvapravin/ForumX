import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Eye, Link2, MessageSquare, Pencil, SendHorizontal, ThumbsDown, ThumbsUp, Check, X, Trash2, AlertTriangle, MoreVertical, Archive, EyeOff, Flag } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { DashboardQuestion } from '../../types/dashboard'
import { questionService } from '../../services/questionService'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'
import { TagBadge } from './TagBadge'

type Props = { question: DashboardQuestion }

export const QuestionCard = ({ question }: Props) => {
  const qId = Number(question.id)
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)

  const [commentText, setCommentText] = useState('')
  const [showComment, setShowComment] = useState(false)
  const [copied, setCopied] = useState(false)

  // Load persisted interaction state
  const { data: state } = useQuery({
    queryKey: ['interactions', qId],
    queryFn: () => questionService.getInteractions(qId),
    staleTime: 0,
    refetchInterval: 3000,
  })

  // Options menu state
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const [isArchived, setIsArchived] = useState(() => {
    return Boolean(question.archived) || questionService.getArchivedIds().includes(qId)
  })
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
    const handleArchiveUpdate = () => {
      setIsArchived(Boolean(question.archived) || questionService.getArchivedIds().includes(qId))
    }
    handleArchiveUpdate()
    window.addEventListener('forumx_archive_updated', handleArchiveUpdate)
    return () => window.removeEventListener('forumx_archive_updated', handleArchiveUpdate)
  }, [question.archived, qId])

  const archiveMutation = useMutation({
    mutationFn: () => questionService.toggleArchive(qId),
    onSuccess: (updated) => {
      setIsArchived(updated.archived)
      queryClient.invalidateQueries({ queryKey: ['homeFeed'] })
      queryClient.invalidateQueries({ queryKey: ['dashboardFeed'] })
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['archivedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['savedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['question', qId] })
    },
  })

  // Parse text vs embedded image from description/summary
  const parseDescription = (raw: string) => {
    const imageRegex = /!\[.*?\]\((.*?)\)/
    const match = imageRegex.exec(raw)
    const imageUrl = match ? match[1] : null
    const text = raw.replace(/!\[.*?\]\((.*?)\)/g, '').trim()
    return { text, imageUrl }
  }

  // Edit question state
  const [isEditing, setIsEditing] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [editTitle, setEditTitle] = useState(question.title)
  const [editImage, setEditImage] = useState<string | null>(
    () => parseDescription(question.summary || '').imageUrl
  )
  const [editDescription, setEditDescription] = useState(() => parseDescription(question.summary || '').text)

  const isAuthor = (() => {
    if (question.archived) return true
    const rawUser = user || tokenStorage.getUser()
    if (!rawUser) return false

    if (rawUser.roles?.some((r: string) => r.toUpperCase().includes('MODERATOR') || r.toUpperCase().includes('ADMIN'))) return true

    const qUsername = (question.author.username || '').trim().toLowerCase()
    const qName = (question.author.name || '').trim().toLowerCase()

    const myUsername = (rawUser.username || '').trim().toLowerCase()
    const myDisplayName = (rawUser.displayName || '').trim().toLowerCase()
    const myFullName = `${rawUser.firstName || ''} ${rawUser.lastName || ''}`.trim().toLowerCase()
    const myEmailPrefix = (rawUser.email || '').split('@')[0].trim().toLowerCase()

    // 1. Precise username match
    if (qUsername && myUsername && qUsername === myUsername) return true

    // 2. Precise full name / display name match
    if (qName) {
      if (myDisplayName && (qName === myDisplayName || myDisplayName.includes(qName) || qName.includes(myDisplayName))) return true
      if (myFullName && (qName === myFullName || myFullName.includes(qName) || qName.includes(myFullName))) return true
      if (myUsername && qName === myUsername) return true
      if (myEmailPrefix && qName === myEmailPrefix) return true
    }

    return false
  })()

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
      setIsEditing(false)
      queryClient.setQueryData(['question', qId], updated)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['communityQuestions'] })
      queryClient.refetchQueries({ queryKey: ['questions'] })
    },
  })

  const deleteQuestionMutation = useMutation({
    mutationFn: () => questionService.deleteQuestion(qId),
    onSuccess: () => {
      setIsEditing(false)
      setShowDeleteConfirm(false)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
      queryClient.invalidateQueries({ queryKey: ['communityQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['savedQuestions'] })
      queryClient.invalidateQueries({ queryKey: ['archivedQuestions'] })
      queryClient.refetchQueries({ queryKey: ['questions'] })
      queryClient.refetchQueries({ queryKey: ['communityQuestions'] })
    },
    onError: (err) => {
      console.error('Failed to delete question:', err)
      setIsEditing(false)
      setShowDeleteConfirm(false)
    },
  })

  const cardUser = user || tokenStorage.getUser()
  const cardUserId = cardUser?.id || cardUser?.userId || 'guest'
  const voteStorageKey = `forumx_vote_${cardUserId}_${qId}`

  const [activeVote, setActiveVote] = useState<'LIKE' | 'DISLIKE' | null>(() => {
    return (localStorage.getItem(voteStorageKey) as 'LIKE' | 'DISLIKE' | null) || null
  })
  const [localBookmarked, setLocalBookmarked] = useState<boolean | null>(null)

  const [voteError, setVoteError] = useState('')

  const voteMutation = useMutation({
    mutationFn: (voteType: 'LIKE' | 'DISLIKE') => questionService.vote(qId, voteType),
    onSuccess: (data) => {
      setVoteError('')
      if (data.userVote !== undefined) {
        const next = data.userVote === 'UPVOTE' || data.userVote === 'LIKE' ? 'LIKE' : data.userVote === 'DOWNVOTE' || data.userVote === 'DISLIKE' ? 'DISLIKE' : null
        setActiveVote(next)
        if (next) localStorage.setItem(voteStorageKey, next)
        else localStorage.removeItem(voteStorageKey)
      }
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      queryClient.invalidateQueries({ queryKey: ['questions'] })
    },
    onError: (err: any) => {
      setActiveVote(null)
      localStorage.removeItem(voteStorageKey)
      const serverMsg = err?.response?.data?.message || err?.message || ''
      if (err?.response?.status === 403 || serverMsg.toLowerCase().includes('own content') || serverMsg.toLowerCase().includes('own posts')) {
        setVoteError('Users cannot vote on their own posts')
      } else {
        setVoteError(serverMsg || 'Vote failed')
      }
      setTimeout(() => setVoteError(''), 3500)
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
    let nextVote: 'LIKE' | 'DISLIKE' | null = voteType
    if (activeVote === voteType) {
      nextVote = null
      localStorage.removeItem(voteStorageKey)
    } else {
      localStorage.setItem(voteStorageKey, voteType)
    }
    setActiveVote(nextVote)
    voteMutation.mutate(voteType)
  }

  const handleToggleArchive = () => {
    const nextState = !isArchived
    setIsArchived(nextState)
    archiveMutation.mutate()
    setMenuOpen(false)
  }

  const commentMutation = useMutation({
    mutationFn: (body: string) => questionService.addComment(qId, body),
    onSuccess: () => {
      setCommentText('')
      setShowComment(false)
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
    },
  })

  const userVote = activeVote
  const commentCount = state?.comments?.length ?? question.answers
  const bookmarked = localBookmarked ?? state?.bookmarked ?? false

  const netScore = state?.likeCount ?? question.votes ?? 0

  const displayLikes = (() => {
    if (userVote === 'LIKE') return Math.max(1, netScore)
    return netScore > 0 ? netScore : 0
  })()

  const displayDislikes = (() => {
    if (userVote === 'DISLIKE') return Math.max(1, Math.abs(netScore))
    return netScore < 0 ? Math.abs(netScore) : 0
  })()

  const cardViewKey = `forumx_unique_view_${cardUserId}_${qId}`
  const savedCardViews = localStorage.getItem(cardViewKey)
  const displayViews = savedCardViews ? Number(savedCardViews) : (state?.viewCount ?? question.views)

  const handleShare = async () => {
    const url = `${window.location.origin}/questions/${question.id}`
    try { await navigator.clipboard.writeText(url) } catch { /* ignore */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const isArchivedPage = window.location.pathname.startsWith('/archived')

  if (isArchived && !isArchivedPage) {
    return null
  }

  if (isHidden) {
    return (
      <div className="rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-6 py-4 text-center text-[13px] text-[var(--text-secondary)]">
        Question marked as <strong className="text-[var(--text-primary)]">Not Interested</strong>.
        <button
          className="ml-3 font-semibold text-[#2563eb] hover:underline"
          type="button"
          onClick={() => setIsHidden(false)}
        >
          Undo
        </button>
      </div>
    )
  }

  return (
    <article className="rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-card)] px-[28px] py-[22px] transition duration-200 hover:border-[#355C99] hover:shadow-[0_22px_60px_rgba(0,0,0,0.10)]">

      {/* ── Header: Community, Author, Timestamp (Left) & Options Menu (Right) ── */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          {question.communityName ? (
            <>
              <Link
                to={`/communities/${question.communityId}`}
                className="flex items-center gap-1.5 font-bold text-[var(--text-primary)] hover:text-[#2563eb] transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="flex size-5 items-center justify-center rounded-full bg-[#2563eb] text-[10px] font-black text-white">⚡</span>
                {question.communityName}
              </Link>
              <span className="text-[var(--text-muted)]">•</span>
            </>
          ) : null}

          <span className="font-semibold text-[#2563eb]">
            {question.isCommunityAuthor ? 'Author' : question.author.name}
          </span>

          <span className="text-[var(--text-muted)]">•</span>
          <span className="text-[var(--text-muted)]">{question.postedAt}</span>
        </div>

        {/* Options menu straight inline with username header */}
        {!isEditing ? (
          <div className="relative shrink-0" ref={menuRef}>
            <button
              aria-expanded={menuOpen}
              aria-label="Question options"
              className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
              title="Options"
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen ? (
              <div className="absolute right-0 top-7 z-30 w-44 overflow-hidden rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                {isAuthor ? (
                  <>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      type="button"
                      onClick={() => {
                        const parsed = parseDescription(question.summary || '')
                        setEditTitle(question.title)
                        setEditDescription(parsed.text)
                        setEditImage(parsed.imageUrl)
                        setIsEditing(true)
                        setMenuOpen(false)
                      }}
                    >
                      <Pencil className="text-[#2563eb]" size={14} /> Edit
                    </button>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      type="button"
                      onClick={handleToggleArchive}
                    >
                      <Archive className="text-[#8b5cf6]" size={14} />
                      {isArchived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      type="button"
                      onClick={() => {
                        bookmarkMutation.mutate()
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
                  </>
                ) : (
                  <>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      type="button"
                      onClick={handleToggleArchive}
                    >
                      <Archive className="text-[#8b5cf6]" size={14} />
                      {isArchived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      type="button"
                      onClick={() => {
                        bookmarkMutation.mutate()
                        setMenuOpen(false)
                      }}
                    >
                      <Bookmark className={bookmarked ? 'fill-current text-[#eab308]' : 'text-[#eab308]'} size={14} />
                      {bookmarked ? 'Unsave' : 'Save'}
                    </button>
                    <div className="my-1 border-t border-[var(--border-color)]" />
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
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* ── Question content ───────────────────────────────── */}
      <div className="min-w-0">
        {isEditing ? (
          <div className="rounded-[16px] border border-[#2563eb]/30 bg-[var(--bg-surface)] p-4 shadow-sm space-y-3 transition-all">
            <span className="text-[12px] font-bold uppercase tracking-wider text-[#2563eb]">Edit Question</span>

            {/* Title */}
            <input
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-[15px] font-bold text-[var(--text-primary)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Question title..."
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />

            {/* Description (text only) */}
            <textarea
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-[13px] leading-relaxed text-[var(--text-primary)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 resize-none"
              placeholder="Question details or description..."
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />

            {/* Image preview */}
            {editImage ? (
              <div className="relative inline-block overflow-hidden rounded-xl border border-[var(--border-color)]">
                <img src={editImage} alt="Attached" className="max-h-40 rounded-xl object-cover" />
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

            {/* Actions */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <button
                  className="flex items-center gap-1.5 rounded-[10px] bg-[#2563eb] px-4 py-2 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#1d4ed8] disabled:opacity-40"
                  disabled={!editTitle.trim() || updateQuestionMutation.isPending}
                  type="button"
                  onClick={() => updateQuestionMutation.mutate()}
                >
                  <Check size={14} /> {updateQuestionMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-[12px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    const parsed = parseDescription(question.summary || '')
                    setEditTitle(question.title)
                    setEditDescription(parsed.text)
                    setEditImage(parsed.imageUrl)
                  }}
                >
                  <X size={14} /> Cancel
                </button>
              </div>
              <button
                className="flex items-center gap-1.5 rounded-[10px] border border-[#ef4444]/30 bg-[#fef2f2] px-4 py-2 text-[12px] font-bold text-[#ef4444] transition hover:bg-[#ef4444] hover:text-white"
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        ) : (
          <>
            {isArchived ? (
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#8b5cf6]">
                <Archive size={12} /> Archived — Only Visible to You
              </div>
            ) : null}
            <h2 className="text-[17px] font-bold leading-[1.3] text-[var(--text-primary)]">
              <Link className="hover:text-[#2563eb] transition-colors" to={`/questions/${question.id}`}>
                {question.title}
              </Link>
            </h2>
            {question.summary ? (
              (() => {
                const { text, imageUrl } = parseDescription(question.summary)
                const showText = text && text.trim().toLowerCase() !== question.title.trim().toLowerCase()
                return (
                  <>
                    {showText ? (
                      <p className="mt-2 text-[13px] leading-[1.65] text-[var(--text-secondary)] whitespace-pre-wrap">{text}</p>
                    ) : null}
                    {imageUrl ? (
                      <div className="mt-3 flex justify-center">
                        <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] max-w-2xl w-full shadow-sm">
                          <img src={imageUrl} alt="Attached post image" className="max-h-[450px] w-full object-cover" />
                        </div>
                      </div>
                    ) : null}
                  </>
                )
              })()
            ) : null}
            {question.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-[8px]">
                {question.tags.map((tag, i) => (
                  <TagBadge key={`${question.id}-${tag}-${i}`} label={tag} />
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      {isReported ? (
        <div className="mt-2 rounded-xl bg-[#fef2f2] p-2 text-center text-[12px] font-semibold text-[#ef4444]">
          Question reported to moderators. Thank you for keeping ForumX safe!
        </div>
      ) : null}

      {/* ── Custom Delete Confirmation Modal ────────────────────── */}
      {showDeleteConfirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#fef2f2] text-[#ef4444]">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-[17px] font-bold text-[var(--text-primary)]">Delete Question?</h3>
                <p className="text-[13px] text-[var(--text-secondary)]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--text-muted)] bg-[var(--bg-surface)] p-3.5 rounded-[14px] border border-[var(--border-color)]">
              Are you sure you want to permanently delete <strong className="text-[var(--text-primary)]">"{question.title}"</strong>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                className="rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="flex items-center gap-1.5 rounded-[12px] bg-[#ef4444] px-5 py-2.5 text-[13px] font-bold text-white shadow-lg shadow-[#ef4444]/25 transition hover:bg-[#dc2626] disabled:opacity-50"
                disabled={deleteQuestionMutation.isPending}
                type="button"
                onClick={() => deleteQuestionMutation.mutate()}
              >
                <Trash2 size={15} />
                {deleteQuestionMutation.isPending ? 'Deleting...' : 'Delete Question'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Action bar ─────────────────────────────────────── */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
        <div className="flex items-center gap-[2px]">

          {/* Like */}
          <button
            className={['flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-bold transition active:scale-95',
              userVote === 'LIKE' ? 'bg-[#eff6ff] text-[#2563eb] border border-[#2563eb]/30 shadow-sm' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#2563eb]'].join(' ')}
            type="button"
            onClick={() => handleVote('LIKE')}
          >
            <ThumbsUp
              size={14}
              strokeWidth={userVote === 'LIKE' ? 2.5 : 1.8}
              fill={userVote === 'LIKE' ? '#2563eb' : 'none'}
              className={userVote === 'LIKE' ? 'text-[#2563eb]' : ''}
            />
            {displayLikes}
          </button>

          {/* Dislike */}
          <button
            className={['flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-bold transition active:scale-95',
              userVote === 'DISLIKE' ? 'bg-[#fef2f2] text-[#ef4444] border border-[#ef4444]/30 shadow-sm' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#ef4444]'].join(' ')}
            type="button"
            onClick={() => handleVote('DISLIKE')}
          >
            <ThumbsDown
              size={14}
              strokeWidth={userVote === 'DISLIKE' ? 2.5 : 1.8}
              fill={userVote === 'DISLIKE' ? '#ef4444' : 'none'}
              className={userVote === 'DISLIKE' ? 'text-[#ef4444]' : ''}
            />
            {displayDislikes}
          </button>

          {/* Comment toggle */}
          <button
            className={['flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition',
              showComment ? 'bg-[var(--bg-hover)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'].join(' ')}
            type="button"
            onClick={() => setShowComment(v => !v)}
          >
            <MessageSquare size={14} strokeWidth={1.8} />
            {commentCount}
          </button>

          {/* Views */}
          <span className="flex items-center gap-1 px-2.5 py-1.5 text-[12px] text-[var(--text-muted)]">
            <Eye size={14} strokeWidth={1.6} />
            {displayViews}
          </span>

          {/* Share */}
          <button
            className={['flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition',
              copied ? 'bg-[#dcfce7] text-[#16a34a]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[#2563eb]'].join(' ')}
            type="button"
            onClick={handleShare}
          >
            <Link2 size={14} strokeWidth={1.8} />
            {copied ? 'Copied!' : 'Share'}
          </button>
        </div>
      </div>

      {voteError ? (
        <div className="mt-2 text-center text-[12px] font-semibold text-[#ef4444] animate-in fade-in duration-200">
          ⚠️ {voteError}
        </div>
      ) : null}

      {/* ── Comment input ──────────────────────────────────── */}
      {showComment ? (
        <div className="mt-3 flex items-center gap-2">
          <input
            autoFocus
            className="flex-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
            placeholder="Write a comment..."
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') commentMutation.mutate(commentText) }}
          />
          <button
            aria-label="Post comment"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white transition hover:bg-[#1d4ed8] disabled:opacity-40"
            disabled={!commentText.trim() || commentMutation.isPending}
            type="button"
            onClick={() => commentMutation.mutate(commentText)}
          >
            <SendHorizontal size={15} />
          </button>
        </div>
      ) : null}
    </article>
  )
}
