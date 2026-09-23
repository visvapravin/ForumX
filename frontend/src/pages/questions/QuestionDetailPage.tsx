import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Image,
  FileText,
  Link2,
  MessageSquare,
  Pencil,
  SendHorizontal,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { questionService } from '../../services/questionService'
import { answerService } from '../../services/answerService'
import { UserAvatar } from '../../components/dashboard/UserAvatar'
import { routePaths } from '../../routes/routePaths'
import { useTenantSlug } from '../../hooks/useTenantSlug'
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

const ConfirmDeleteModal = ({
  isOpen,
  title,
  message,
  onConfirm,
  onClose,
  isLoading,
}: {
  isOpen: boolean
  title: string
  message: string
  onConfirm: () => void
  onClose: () => void
  isLoading?: boolean
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#ef4444]/10 text-[#ef4444]">
          <AlertTriangle size={24} />
        </div>
        <div className="space-y-1">
          <h3 className="text-[17px] font-bold text-[var(--text-primary)]">{title}</h3>
          <p className="text-[13px] text-[var(--text-muted)] leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button
            className="flex-1 rounded-full border border-[var(--border-color)] py-2 text-[13px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
            disabled={isLoading}
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="flex-1 rounded-full bg-[#ef4444] py-2 text-[13px] font-bold text-white shadow-md transition hover:bg-[#dc2626] disabled:opacity-50"
            disabled={isLoading}
            type="button"
            onClick={onConfirm}
          >
            {isLoading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

const CommentItem = ({
  comment,
  currentUserId,
  currentUsername,
  onReply,
}: {
  comment: any
  currentUserId: string | number
  currentUsername: string
  onReply: (authorName: string) => void
}) => {
  const commentId = comment.id
  const storageKey = `forumx_comment_vote_${currentUserId}_${commentId}`
  const [activeVote, setActiveVote] = useState<'LIKE' | 'DISLIKE' | null>(() => {
    return (localStorage.getItem(storageKey) as 'LIKE' | 'DISLIKE' | null) || null
  })
  const [score, setScore] = useState<number>(0)
  const [commentVoteError, setCommentVoteError] = useState('')

  // Inline comment edit & delete state
  const [isEditing, setIsEditing] = useState(false)
  const [commentContent, setCommentContent] = useState(comment.body || comment.content || '')
  const [editInputText, setEditInputText] = useState(comment.body || comment.content || '')
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDeleted, setIsDeleted] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const authorName = comment.authorName || comment.authorUsername || 'Anonymous'
  const cAuthor = (comment.authorUsername || comment.authorName || '').trim().toLowerCase()
  const myName = (currentUsername || '').trim().toLowerCase()
  const isCommentAuthor = Boolean(cAuthor && myName && cAuthor === myName)

  useEffect(() => {
    if (!commentId) return
    questionService.getCommentScore(commentId).then(setScore).catch(() => {})
  }, [commentId])

  const handleVote = async (voteType: 'LIKE' | 'DISLIKE') => {
    setCommentVoteError('')
    const prevVote = activeVote
    const prevScore = score

    let next: 'LIKE' | 'DISLIKE' | null = voteType
    let delta = 0
    if (prevVote === voteType) {
      next = null
      localStorage.removeItem(storageKey)
      delta = voteType === 'LIKE' ? -1 : 1
    } else if (prevVote === 'LIKE' && voteType === 'DISLIKE') {
      localStorage.setItem(storageKey, 'DISLIKE')
      delta = -2
    } else if (prevVote === 'DISLIKE' && voteType === 'LIKE') {
      localStorage.setItem(storageKey, 'LIKE')
      delta = 2
    } else {
      localStorage.setItem(storageKey, voteType)
      delta = voteType === 'LIKE' ? 1 : -1
    }

    setActiveVote(next)
    setScore((s) => s + delta)

    try {
      const res = await questionService.voteComment(commentId, voteType)
      if (res.userVote !== undefined) {
        const serverVote =
          res.userVote === 'UPVOTE' || res.userVote === 'LIKE'
            ? 'LIKE'
            : res.userVote === 'DOWNVOTE' || res.userVote === 'DISLIKE'
            ? 'DISLIKE'
            : null
        setActiveVote(serverVote)
        if (serverVote) localStorage.setItem(storageKey, serverVote)
        else localStorage.removeItem(storageKey)
      }
      if (typeof res.score === 'number') setScore(res.score)
    } catch (err: any) {
      setActiveVote(null)
      setScore(prevScore)
      localStorage.removeItem(storageKey)
      const serverMsg = err?.response?.data?.message || err?.message || ''
      if (
        err?.response?.status === 403 ||
        serverMsg.toLowerCase().includes('own content') ||
        serverMsg.toLowerCase().includes('own posts') ||
        serverMsg.toLowerCase().includes('own comments')
      ) {
        setCommentVoteError('Users cannot vote on their own comments')
      } else {
        setCommentVoteError(serverMsg || 'Vote failed')
      }
      setTimeout(() => setCommentVoteError(''), 3500)
    }
  }

  const handleSaveEdit = async () => {
    setCommentVoteError('')
    const trimmed = editInputText.trim()
    if (!trimmed) {
      setCommentVoteError('Comment cannot be empty')
      return
    }
    if (trimmed.length < 2) {
      setCommentVoteError('Comment must be at least 2 characters long')
      return
    }

    setIsSavingEdit(true)
    try {
      await questionService.updateComment(commentId, trimmed)
      setCommentContent(trimmed)
      setIsEditing(false)
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.message || ''
      setCommentVoteError(serverMsg || 'Failed to update comment')
    } finally {
      setIsSavingEdit(false)
    }
  }

  const confirmDeleteComment = async () => {
    setIsDeleting(true)
    try {
      await questionService.deleteComment(commentId)
      setIsDeleted(true)
      setShowDeleteModal(false)
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.message || ''
      setCommentVoteError(serverMsg || 'Failed to delete comment')
    } finally {
      setIsDeleting(false)
    }
  }

  if (isDeleted) return null

  const displayLikes = activeVote === 'LIKE' ? Math.max(1, score) : score > 0 ? score : 0
  const displayDislikes = activeVote === 'DISLIKE' ? Math.max(1, Math.abs(score)) : score < 0 ? Math.abs(score) : 0

  return (
    <>
      <div className="flex gap-3 text-[13px] rounded-2xl bg-[var(--bg-surface)] p-3 border-l-2 border-[#a855f7]/30 shadow-xs transition hover:border-[#a855f7]">
        <UserAvatar name={authorName} size="sm" />
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#a855f7]">{authorName}</span>
          </div>

          {isEditing ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <input
                  className="flex-1 rounded-full border border-[#a855f7]/40 bg-[var(--bg-card)] px-4 py-1.5 text-[13px] text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-[#a855f7]/30"
                  type="text"
                  value={editInputText}
                  onChange={(e) => setEditInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveEdit()
                  }}
                />
                <button
                  className="rounded-full bg-[#2563eb] px-4 py-1.5 text-[11px] font-bold text-white shadow-sm disabled:opacity-50 transition hover:bg-[#1d4ed8]"
                  disabled={isSavingEdit || editInputText.trim().length < 2}
                  type="button"
                  onClick={handleSaveEdit}
                >
                  {isSavingEdit ? 'Saving...' : 'Save'}
                </button>
                <button
                  className="rounded-full border border-[var(--border-color)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
                  type="button"
                  onClick={() => {
                    setEditInputText(commentContent)
                    setCommentVoteError('')
                    setIsEditing(false)
                  }}
                >
                  Cancel
                </button>
                <button
                  className="flex items-center gap-1 rounded-full border border-[#ef4444]/30 bg-[#fef2f2] px-3 py-1.5 text-[11px] font-bold text-[#ef4444] transition hover:bg-[#fee2e2]"
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[var(--text-primary)] leading-relaxed">{commentContent}</p>
          )}

          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] pt-1">
            <button
              className={['flex items-center gap-1 px-2.5 py-0.5 rounded-full transition', activeVote === 'LIKE' ? 'font-bold bg-[#2563eb]/10 text-[#2563eb]' : 'hover:bg-[var(--bg-hover)] hover:text-[#2563eb]'].join(' ')}
              type="button"
              onClick={() => handleVote('LIKE')}
            >
              <ThumbsUp size={12} fill={activeVote === 'LIKE' ? '#2563eb' : 'none'} className={activeVote === 'LIKE' ? 'text-[#2563eb]' : ''} />
              <span>{displayLikes}</span>
            </button>
            <button
              className={['flex items-center gap-1 px-2.5 py-0.5 rounded-full transition', activeVote === 'DISLIKE' ? 'font-bold bg-[#ef4444]/10 text-[#ef4444]' : 'hover:bg-[var(--bg-hover)] hover:text-[#ef4444]'].join(' ')}
              type="button"
              onClick={() => handleVote('DISLIKE')}
            >
              <ThumbsDown size={12} fill={activeVote === 'DISLIKE' ? '#ef4444' : 'none'} className={activeVote === 'DISLIKE' ? 'text-[#ef4444]' : ''} />
              <span>{displayDislikes}</span>
            </button>
            <button
              className="flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold transition hover:bg-[#a855f7]/10 hover:text-[#a855f7]"
              type="button"
              onClick={() => onReply(authorName)}
            >
              Reply
            </button>
            {isCommentAuthor && !isEditing ? (
              <>
                <button
                  className="flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[#2563eb] transition hover:bg-[#2563eb]/10"
                  type="button"
                  onClick={() => {
                    setEditInputText(commentContent)
                    setCommentVoteError('')
                    setIsEditing(true)
                  }}
                >
                  <Pencil size={11} /> Edit
                </button>
                <button
                  className="flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[#ef4444] transition hover:bg-[#ef4444]/10"
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                >
                  <Trash2 size={11} /> Delete
                </button>
              </>
            ) : null}
          </div>
          {commentVoteError ? (
            <div className="text-[11px] font-semibold text-[#ef4444] pt-1">
              ⚠️ {commentVoteError}
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        title="Delete Comment"
        message="Are you sure you want to delete this comment? This action cannot be undone."
        isLoading={isDeleting}
        onConfirm={confirmDeleteComment}
        onClose={() => setShowDeleteModal(false)}
      />
    </>
  )
}

export const QuestionDetailPage = () => {
  const { id } = useParams<{ id: string; tenantSlug?: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const tenantSlug = useTenantSlug()
  const user = useAuthStore((state) => state.user)
  const qId = Number(id)

  if (!id || isNaN(qId) || qId <= 0) {
    return <Navigate to={routePaths.dashboard} replace />
  }

  const currentUser = user || tokenStorage.getUser()
  const currentUserId = currentUser?.id || currentUser?.userId || 'guest'
  const currentUsername = currentUser?.username || currentUser?.displayName || 'You'

  // Question detail query
  const { data: question, isLoading } = useQuery({
    queryKey: ['question', qId],
    queryFn: () => questionService.getQuestion(qId),
    enabled: !!id,
    staleTime: 0,
  })

  // Answers list query
  const { data: answers = [] } = useQuery({
    queryKey: ['answers', qId],
    queryFn: () => answerService.getAnswersForQuestion(qId),
    enabled: !!id,
  })

  // Question interactions query (score, comments, bookmark)
  const { data: state } = useQuery({
    queryKey: ['interactions', qId],
    queryFn: () => questionService.getInteractions(qId),
    enabled: !!id,
    staleTime: 0,
    refetchInterval: 3000,
  })

  // UI state
  const [showQuestionComments, setShowQuestionComments] = useState(true)
  const [newAnswerContent, setNewAnswerContent] = useState('')
  const [answerSubmitError, setAnswerSubmitError] = useState('')
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Question comment input & ref
  const [qCommentText, setQCommentText] = useState('')
  const qCommentInputRef = useRef<HTMLInputElement>(null)

  const handleReplyToQuestionComment = (authorName: string) => {
    setQCommentText(`@${authorName} `)
    setShowQuestionComments(true)
    setTimeout(() => qCommentInputRef.current?.focus(), 100)
  }

  const handleReplyToAnswerComment = (answerId: number, authorName: string) => {
    setAnswerCommentTexts((prev) => ({ ...prev, [answerId]: `@${authorName} ` }))
    setExpandedAnswerComments((prev) => ({ ...prev, [answerId]: true }))
  }

  // Answer comment toggle & input state
  const [expandedAnswerComments, setExpandedAnswerComments] = useState<Record<number, boolean>>({})
  const [answerCommentTexts, setAnswerCommentTexts] = useState<Record<number, string>>({})
  const [answerInteractions, setAnswerInteractions] = useState<Record<number, { score: number; userVote: 'LIKE' | 'DISLIKE' | null; comments: any[] }>>({})

  // Answer edit state
  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null)
  const [editAnswerText, setEditAnswerText] = useState('')
  const [isUpdatingAnswer, setIsUpdatingAnswer] = useState(false)

  const handleSaveAnswerEdit = async (answerId: number) => {
    const trimmed = editAnswerText.trim()
    if (!trimmed || trimmed.length < 10) return
    setIsUpdatingAnswer(true)
    try {
      await answerService.updateAnswer(answerId, trimmed)
      setEditingAnswerId(null)
      await queryClient.invalidateQueries({ queryKey: ['answers', qId] })
    } catch {
      // ignore
    } finally {
      setIsUpdatingAnswer(false)
    }
  }

  const [deletingAnswerId, setDeletingAnswerId] = useState<number | null>(null)
  const [isDeletingAnswer, setIsDeletingAnswer] = useState(false)

  const confirmDeleteAnswer = async () => {
    if (!deletingAnswerId) return
    setIsDeletingAnswer(true)
    try {
      await answerService.deleteAnswer(deletingAnswerId)
      setDeletingAnswerId(null)
      await queryClient.invalidateQueries({ queryKey: ['answers', qId] })
    } catch {
      // ignore
    } finally {
      setIsDeletingAnswer(false)
    }
  }

  const handleAnswerVote = async (answerId: number, voteType: 'LIKE' | 'DISLIKE') => {
    setVoteError('')
    const storageKey = `forumx_answer_vote_${currentUserId}_${answerId}`
    const currentInteraction = answerInteractions[answerId] || { score: 0, userVote: null, comments: [] }
    const prevVote = (localStorage.getItem(storageKey) as 'LIKE' | 'DISLIKE' | null) || currentInteraction.userVote
    const prevScore = currentInteraction.score

    let nextVote: 'LIKE' | 'DISLIKE' | null = voteType
    let delta = 0

    if (prevVote === voteType) {
      nextVote = null
      localStorage.removeItem(storageKey)
      delta = voteType === 'LIKE' ? -1 : 1
    } else if (prevVote === 'LIKE' && voteType === 'DISLIKE') {
      localStorage.setItem(storageKey, 'DISLIKE')
      delta = -2
    } else if (prevVote === 'DISLIKE' && voteType === 'LIKE') {
      localStorage.setItem(storageKey, 'LIKE')
      delta = 2
    } else {
      localStorage.setItem(storageKey, voteType)
      delta = voteType === 'LIKE' ? 1 : -1
    }

    setAnswerInteractions((prev) => ({
      ...prev,
      [answerId]: {
        ...prev[answerId],
        score: prevScore + delta,
        userVote: nextVote,
      },
    }))

    try {
      const res = await answerService.voteAnswer(answerId, voteType)
      if (res.userVote !== undefined) {
        const serverVote =
          res.userVote === 'UPVOTE' || res.userVote === 'LIKE'
            ? 'LIKE'
            : res.userVote === 'DOWNVOTE' || res.userVote === 'DISLIKE'
            ? 'DISLIKE'
            : null
        setAnswerInteractions((prev) => ({
          ...prev,
          [answerId]: {
            ...prev[answerId],
            userVote: serverVote,
            score: typeof res.score === 'number' ? res.score : prev[answerId]?.score ?? 0,
          },
        }))
        if (serverVote) localStorage.setItem(storageKey, serverVote)
        else localStorage.removeItem(storageKey)
      }
    } catch (err: any) {
      localStorage.removeItem(storageKey)
      setAnswerInteractions((prev) => ({
        ...prev,
        [answerId]: {
          ...prev[answerId],
          score: prevScore,
          userVote: null,
        },
      }))
      const serverMsg = err?.response?.data?.message || err?.message || ''
      if (
        err?.response?.status === 403 ||
        serverMsg.toLowerCase().includes('own content') ||
        serverMsg.toLowerCase().includes('own posts') ||
        serverMsg.toLowerCase().includes('own answers')
      ) {
        setVoteError('Users cannot vote on their own answers')
      } else {
        setVoteError(serverMsg || 'Vote failed')
      }
      setTimeout(() => setVoteError(''), 3500)
    }
  }

  // Fetch interactions (score, comments) for each answer
  useEffect(() => {
    answers.forEach(async (ans) => {
      try {
        const storageKey = `forumx_answer_vote_${currentUserId}_${ans.id}`
        const savedVote = (localStorage.getItem(storageKey) as 'LIKE' | 'DISLIKE' | null) || null

        const [score, comments] = await Promise.all([
          answerService.getAnswerScore(ans.id),
          answerService.getAnswerComments(ans.id),
        ])
        setAnswerInteractions((prev) => ({
          ...prev,
          [ans.id]: { score, userVote: savedVote ?? prev[ans.id]?.userVote ?? null, comments },
        }))
      } catch {
        // ignore
      }
    })
  }, [answers, currentUserId])

  // Parse markdown description vs image
  const parseDescription = (raw: string) => {
    const imageRegex = /!\[.*?\]\((.*?)\)/
    const match = imageRegex.exec(raw)
    const imageUrl = match ? match[1] : null
    const text = raw.replace(/!\[.*?\]\((.*?)\)/g, '').trim()
    return { text, imageUrl }
  }

  // Edit question state
  const [isEditingQuestion, setIsEditingQuestion] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')

  const updateQuestionMutation = useMutation({
    mutationFn: () => {
      const finalDescription = editDescription.trim()
      return questionService.updateQuestion(qId, { title: editTitle, description: finalDescription || undefined })
    },
    onSuccess: (updated) => {
      setIsEditingQuestion(false)
      queryClient.setQueryData(['question', qId], updated)
      queryClient.invalidateQueries({ queryKey: ['questions'] })
    },
  })

  // Question Voting
  const voteStorageKey = `forumx_vote_${currentUserId}_${qId}`

  const [activeVote, setActiveVote] = useState<'LIKE' | 'DISLIKE' | null>(() => {
    return (localStorage.getItem(voteStorageKey) as 'LIKE' | 'DISLIKE' | null) || null
  })
  const [voteError, setVoteError] = useState('')

  const voteMutation = useMutation({
    mutationFn: (voteType: 'LIKE' | 'DISLIKE') => questionService.vote(qId, voteType),
    onSuccess: (data) => {
      setVoteError('')
      if (data.userVote !== undefined) {
        const next =
          data.userVote === 'UPVOTE' || data.userVote === 'LIKE'
            ? 'LIKE'
            : data.userVote === 'DOWNVOTE' || data.userVote === 'DISLIKE'
            ? 'DISLIKE'
            : null
        setActiveVote(next)
        if (next) localStorage.setItem(voteStorageKey, next)
        else localStorage.removeItem(voteStorageKey)
      }
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      queryClient.invalidateQueries({ queryKey: ['question', qId] })
    },
    onError: (err: any) => {
      setActiveVote(null)
      localStorage.removeItem(voteStorageKey)
      const serverMsg = err?.response?.data?.message || err?.message || ''
      if (
        err?.response?.status === 403 ||
        serverMsg.toLowerCase().includes('own content') ||
        serverMsg.toLowerCase().includes('own posts')
      ) {
        setVoteError('Users cannot vote on their own posts')
      } else {
        setVoteError(serverMsg || 'Vote failed')
      }
      setTimeout(() => setVoteError(''), 3500)
    },
  })

  const handleQuestionVote = (voteType: 'LIKE' | 'DISLIKE') => {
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

  // Question Comment Mutation
  const qCommentMutation = useMutation({
    mutationFn: (body: string) => questionService.addComment(qId, body),
    onSuccess: (newComment) => {
      queryClient.setQueryData(['interactions', qId], (old: any) => ({
        ...old,
        comments: [...(old?.comments ?? []), newComment],
      }))
      queryClient.invalidateQueries({ queryKey: ['interactions', qId] })
      setQCommentText('')
    },
  })

  // Submit Answer Mutation
  const handlePostAnswer = async (e: React.FormEvent) => {
    e.preventDefault()
    setAnswerSubmitError('')
    const trimmed = newAnswerContent.trim()
    if (!trimmed) {
      setAnswerSubmitError('Please enter an answer before posting.')
      return
    }
    if (trimmed.length < 10) {
      setAnswerSubmitError('Answer must be at least 10 characters long.')
      return
    }

    setIsSubmittingAnswer(true)
    try {
      await answerService.createAnswer(qId, trimmed)
      setNewAnswerContent('')
      await queryClient.invalidateQueries({ queryKey: ['answers', qId] })
      await queryClient.invalidateQueries({ queryKey: ['question', qId] })
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || err?.message || ''
      if (serverMsg.toLowerCase().includes('validation') || err?.response?.status === 400) {
        setAnswerSubmitError('Answer content must be at least 10 characters long.')
      } else {
        setAnswerSubmitError(serverMsg || 'Failed to post answer.')
      }
    } finally {
      setIsSubmittingAnswer(false)
    }
  }

  // Post Comment on Answer
  const handlePostAnswerComment = async (answerId: number) => {
    const text = (answerCommentTexts[answerId] || '').trim()
    if (!text) return

    try {
      const newComment = await answerService.addAnswerComment(answerId, text)
      setAnswerCommentTexts((prev) => ({ ...prev, [answerId]: '' }))
      setAnswerInteractions((prev) => ({
        ...prev,
        [answerId]: {
          ...(prev[answerId] || { score: 0, userVote: null, comments: [] }),
          comments: [...(prev[answerId]?.comments || []), newComment],
        },
      }))
    } catch {
      // ignore
    }
  }

  const userVote = activeVote
  const comments = state?.comments ?? []

  const netScore = state?.likeCount ?? question?.voteCount ?? 0

  const displayLikes = (() => {
    if (userVote === 'LIKE') return Math.max(1, netScore)
    return netScore > 0 ? netScore : 0
  })()

  const displayDislikes = (() => {
    if (userVote === 'DISLIKE') return Math.max(1, Math.abs(netScore))
    return netScore < 0 ? Math.abs(netScore) : 0
  })()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[850px] px-4 py-8 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-card)]" />
        ))}
      </div>
    )
  }

  if (!question) {
    return (
      <div className="mx-auto max-w-[850px] px-4 py-12 text-center text-[var(--text-muted)]">
        <p>Question not found.</p>
        <button className="mt-4 text-[#2563eb] underline" onClick={() => navigate(-1)} type="button">
          Go back
        </button>
      </div>
    )
  }

  const authorName = question.authorName || question.authorUsername || 'Username'

  return (
    <div className="mx-auto max-w-[850px] px-4 pb-20">

      {/* ── Top Header Breadcrumb: ← Back  Question Title Goes Here ─────────────────── */}
      <div className="mb-6 flex items-center gap-3 text-[14px]">
        <button
          className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          type="button"
          onClick={() => navigate(tenantSlug ? routePaths.tenant.dashboard(tenantSlug) : routePaths.dashboard)}
        >
          <ArrowLeft size={16} /> Back
        </button>
        <span className="text-[var(--text-muted)]">|</span>
        <span className="truncate font-medium text-[var(--text-muted)] max-w-md">{question.title}</span>
      </div>

      {/* ── Main Question Card ────────────────────────────────────────────────────────── */}
      <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-7 shadow-sm">
        {isEditingQuestion ? (
          <div className="rounded-[16px] border border-[#2563eb]/30 bg-[var(--bg-surface)] p-5 shadow-sm space-y-4">
            <span className="text-[12px] font-bold uppercase tracking-wider text-[#2563eb]">Edit Question</span>
            <input
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 text-[18px] font-bold text-[var(--text-primary)] outline-none transition focus:border-[#2563eb]"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <textarea
              className="w-full rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-[14px] leading-relaxed text-[var(--text-primary)] outline-none resize-none"
              rows={4}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <button
                className="rounded-[10px] bg-[#2563eb] px-4 py-2 text-[13px] font-bold text-white shadow-sm"
                type="button"
                onClick={() => updateQuestionMutation.mutate()}
              >
                Save
              </button>
              <button
                className="rounded-[10px] border border-[var(--border-color)] px-4 py-2 text-[13px] font-semibold text-[var(--text-secondary)]"
                type="button"
                onClick={() => setIsEditingQuestion(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Title */}
            <h1 className="text-[22px] font-bold leading-snug text-[var(--text-primary)]">{question.title}</h1>

            {/* Description (omitted if identical to title) */}
            {question.description ? (() => {
              const { text, imageUrl } = parseDescription(question.description)
              const showText = text && text.trim().toLowerCase() !== question.title.trim().toLowerCase()
              return (
                <div className="mt-3 space-y-3">
                  {showText ? (
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)] whitespace-pre-wrap">{text}</p>
                  ) : null}
                  {imageUrl ? (
                    <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] max-w-xl">
                      <img src={imageUrl} alt="Attached media" className="max-h-[400px] w-full object-cover" />
                    </div>
                  ) : null}
                </div>
              )
            })() : null}

            {/* Bottom Bar: Action Controls (Left) & Author Avatar / Name (Right) */}
            <div className="mt-6 flex items-center justify-between pt-2">

              {/* Action Controls (Left) */}
              <div className="flex items-center gap-4 text-[13px] text-[var(--text-secondary)]">

                {/* Like */}
                <button
                  className={['flex items-center gap-1.5 font-semibold transition active:scale-95',
                    userVote === 'LIKE' ? 'text-[#2563eb]' : 'hover:text-[#2563eb]'].join(' ')}
                  type="button"
                  onClick={() => handleQuestionVote('LIKE')}
                >
                  <ThumbsUp
                    size={16}
                    strokeWidth={userVote === 'LIKE' ? 2.5 : 1.8}
                    fill={userVote === 'LIKE' ? '#2563eb' : 'none'}
                    className={userVote === 'LIKE' ? 'text-[#2563eb]' : ''}
                  />
                  <span>{displayLikes}</span>
                </button>

                {/* Dislike */}
                <button
                  className={['flex items-center gap-1.5 font-semibold transition active:scale-95',
                    userVote === 'DISLIKE' ? 'text-[#ef4444]' : 'hover:text-[#ef4444]'].join(' ')}
                  type="button"
                  onClick={() => handleQuestionVote('DISLIKE')}
                >
                  <ThumbsDown
                    size={16}
                    strokeWidth={userVote === 'DISLIKE' ? 2.5 : 1.8}
                    fill={userVote === 'DISLIKE' ? '#ef4444' : 'none'}
                    className={userVote === 'DISLIKE' ? 'text-[#ef4444]' : ''}
                  />
                  <span>{displayDislikes}</span>
                </button>

                {/* Comments Toggle */}
                <button
                  className="flex items-center gap-1.5 font-semibold transition hover:text-[var(--text-primary)]"
                  type="button"
                  onClick={() => setShowQuestionComments((v) => !v)}
                >
                  <MessageSquare size={16} strokeWidth={1.8} />
                  <span>{comments.length}</span>
                  {showQuestionComments ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              {/* Author Info (Right) */}
              <div className="flex items-center gap-2 text-[13px]">
                <UserAvatar name={authorName} size="sm" />
                <span className="font-bold text-[#a855f7]">{authorName}</span>
                <span className="text-[var(--text-muted)]">{formatPostedAt(question.createdAt)}</span>
              </div>

            </div>
          </>
        )}

        {voteError ? (
          <div className="mt-3 text-center text-[12px] font-semibold text-[#ef4444]">
            ⚠️ {voteError}
          </div>
        ) : null}

        {/* ── Collapsible Question Comments Section (Image 3 style) ────────────────── */}
        {showQuestionComments ? (
          <div className="mt-5 border-t border-[var(--border-color)] pt-4 space-y-3">
            {comments.map((c) => (
              <CommentItem
                key={c.id}
                comment={c}
                currentUserId={currentUserId}
                currentUsername={currentUsername}
                onReply={handleReplyToQuestionComment}
              />
            ))}

            {/* Comment Input Box (Image 3 style) */}
            <div className="mt-4 flex items-center gap-3 pt-2">
              <UserAvatar name={currentUsername} size="sm" />
              <input
                ref={qCommentInputRef}
                className="flex-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[#a855f7]"
                placeholder="Write a comment..."
                type="text"
                value={qCommentText}
                onChange={(e) => setQCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && qCommentText.trim()) qCommentMutation.mutate(qCommentText.trim())
                }}
              />
              <button
                aria-label="Send comment"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#a855f7] text-white shadow-sm transition hover:bg-[#9333ea] disabled:opacity-40"
                disabled={!qCommentText.trim() || qCommentMutation.isPending}
                type="button"
                onClick={() => qCommentMutation.mutate(qCommentText.trim())}
              >
                <SendHorizontal size={15} />
              </button>
            </div>
          </div>
        ) : null}

      </div>

      {/* ── Answers Section ───────────────────────────────────────────────────────────── */}
      <div className="mt-8">
        <h2 className="mb-4 text-[16px] font-bold text-[var(--text-primary)]">
          {answers.length === 1 ? '1 Answer' : `${answers.length} Answers`}
        </h2>

        {answers.length > 0 ? (
          <div className="space-y-4">
            {answers.map((ans) => {
              const interaction = answerInteractions[ans.id] || { score: 0, userVote: null, comments: [] }
              const isAnswerCommentsExpanded = Boolean(expandedAnswerComments[ans.id])
              const answerAuthorName = ans.authorName || ans.authorUsername || 'User'

              const ansLikes = (() => {
                if (interaction.userVote === 'LIKE') return Math.max(1, interaction.score)
                if (interaction.userVote === 'DISLIKE') return 0
                return interaction.score > 0 ? interaction.score : 0
              })()

              const ansDislikes = (() => {
                if (interaction.userVote === 'DISLIKE') return interaction.score < 0 ? Math.abs(interaction.score) : 1
                if (interaction.userVote === 'LIKE') return 0
                return interaction.score < 0 ? Math.abs(interaction.score) : 0
              })()

              const isAnsAuthor = Boolean(
                (ans.authorUsername && currentUsername && ans.authorUsername.toLowerCase() === currentUsername.toLowerCase()) ||
                (ans.authorName && currentUsername && ans.authorName.toLowerCase() === currentUsername.toLowerCase())
              )
              const isEditingThisAnswer = editingAnswerId === ans.id

              return (
                <div key={ans.id} className="rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-6 shadow-sm">
                  {/* Header: Avatar + Author + timestamp */}
                  <div className="flex items-center gap-3">
                    <UserAvatar name={answerAuthorName} size="md" />
                    <div>
                      <h4 className="text-[14px] font-bold text-[#a855f7]">{answerAuthorName}</h4>
                      <p className="text-[12px] text-[var(--text-muted)]">{formatPostedAt(ans.createdAt)}</p>
                    </div>
                  </div>

                  {/* Body / Edit Mode */}
                  {isEditingThisAnswer ? (
                    <div className="mt-4 space-y-3">
                      <textarea
                        className="w-full rounded-[14px] border border-[#2563eb]/40 bg-[var(--bg-surface)] p-3 text-[14px] leading-relaxed text-[var(--text-primary)] outline-none resize-none"
                        rows={4}
                        value={editAnswerText}
                        onChange={(e) => setEditAnswerText(e.target.value)}
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          className="rounded-full bg-[#2563eb] px-4 py-1.5 text-[12px] font-bold text-white shadow-sm disabled:opacity-50"
                          disabled={isUpdatingAnswer || editAnswerText.trim().length < 10}
                          type="button"
                          onClick={() => handleSaveAnswerEdit(ans.id)}
                        >
                          Save Answer
                        </button>
                        <button
                          className="rounded-full border border-[var(--border-color)] px-4 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)]"
                          type="button"
                          onClick={() => setEditingAnswerId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-[14px] leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
                      {ans.content}
                    </p>
                  )}

                  {/* Action Bar */}
                  <div className="mt-5 flex items-center justify-between pt-2 border-t border-[var(--border-color)]">
                    <div className="flex items-center gap-4 text-[13px] text-[var(--text-secondary)]">

                      {/* Like */}
                      <button
                        className={['flex items-center gap-1.5 font-semibold transition active:scale-95',
                          interaction.userVote === 'LIKE' ? 'text-[#2563eb]' : 'hover:text-[#2563eb]'].join(' ')}
                        type="button"
                        onClick={() => handleAnswerVote(ans.id, 'LIKE')}
                      >
                        <ThumbsUp size={16} strokeWidth={interaction.userVote === 'LIKE' ? 2.5 : 1.8} fill={interaction.userVote === 'LIKE' ? 'currentColor' : 'none'} />
                        <span>{ansLikes}</span>
                      </button>

                      {/* Dislike */}
                      <button
                        className={['flex items-center gap-1.5 font-semibold transition active:scale-95',
                          interaction.userVote === 'DISLIKE' ? 'text-[#ef4444]' : 'hover:text-[#ef4444]'].join(' ')}
                        type="button"
                        onClick={() => handleAnswerVote(ans.id, 'DISLIKE')}
                      >
                        <ThumbsDown size={16} strokeWidth={interaction.userVote === 'DISLIKE' ? 2.5 : 1.8} fill={interaction.userVote === 'DISLIKE' ? 'currentColor' : 'none'} />
                        <span>{ansDislikes}</span>
                      </button>

                      {/* Comments Toggle */}
                      <button
                        className="flex items-center gap-1.5 font-semibold transition hover:text-[var(--text-primary)]"
                        type="button"
                        onClick={() =>
                          setExpandedAnswerComments((prev) => ({ ...prev, [ans.id]: !prev[ans.id] }))
                        }
                      >
                        <MessageSquare size={16} strokeWidth={1.8} />
                        <span>{interaction.comments.length}</span>
                        {isAnswerCommentsExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>

                      {/* Edit & Delete Buttons (Moved Downward) */}
                      {isAnsAuthor && !isEditingThisAnswer ? (
                        <>
                          <button
                            className="flex items-center gap-1 font-semibold text-[#2563eb] transition hover:underline"
                            type="button"
                            onClick={() => {
                              setEditingAnswerId(ans.id)
                              setEditAnswerText(ans.content)
                            }}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            className="flex items-center gap-1 font-semibold text-[#ef4444] transition hover:underline"
                            type="button"
                            onClick={() => setDeletingAnswerId(ans.id)}
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>

                  {/* Nested Answer Comments (Image 3 style) */}
                  {isAnswerCommentsExpanded ? (
                    <div className="mt-4 border-t border-[var(--border-color)] pt-3 space-y-3">
                      {interaction.comments.map((c: any) => (
                        <CommentItem
                          key={c.id}
                          comment={c}
                          currentUserId={currentUserId}
                          currentUsername={currentUsername}
                          onReply={(name) => handleReplyToAnswerComment(ans.id, name)}
                        />
                      ))}

                      {/* Answer Comment Input */}
                      <div className="flex items-center gap-3 pt-2">
                        <UserAvatar name={currentUsername} size="sm" />
                        <input
                          className="flex-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[#a855f7]"
                          placeholder="Write a comment..."
                          type="text"
                          value={answerCommentTexts[ans.id] || ''}
                          onChange={(e) =>
                            setAnswerCommentTexts((prev) => ({ ...prev, [ans.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handlePostAnswerComment(ans.id)
                          }}
                        />
                        <button
                          aria-label="Send answer comment"
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#a855f7] text-white shadow-sm transition hover:bg-[#9333ea] disabled:opacity-40"
                          disabled={!(answerCommentTexts[ans.id] || '').trim()}
                          type="button"
                          onClick={() => handlePostAnswerComment(ans.id)}
                        >
                          <SendHorizontal size={15} />
                        </button>
                      </div>
                    </div>
                  ) : null}

                </div>
              )
            })}
          </div>
        ) : (
          <div className="rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-[14px] text-[var(--text-muted)] shadow-sm">
            No answers yet. Be the first to answer this question!
          </div>
        )}
      </div>

      {/* ── Your Answer Input Card (Image 2 & 3 style) ─────────────────────────────────── */}
      <form onSubmit={handlePostAnswer} className="mt-8 rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] p-7 shadow-sm space-y-4">
        <h3 className="text-[16px] font-bold text-[var(--text-primary)]">Your Answer</h3>

        <textarea
          className="min-h-[140px] w-full resize-y rounded-[16px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 text-[14px] leading-relaxed text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[#a855f7] focus:ring-2 focus:ring-[#a855f7]/20"
          placeholder="Write your answer here..."
          value={newAnswerContent}
          onChange={(e) => setNewAnswerContent(e.target.value)}
        />

        {answerSubmitError ? (
          <p className="text-[12px] text-[#ef4444]">{answerSubmitError}</p>
        ) : null}

        {/* Toolbar: Attach (Left) & Post Answer Purple Button (Right) */}
        <div className="flex items-center justify-between pt-2">
          {/* Attachments */}
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-muted)]">Attach:</span>
            <button
              className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium transition hover:border-[#a855f7] hover:text-[#a855f7]"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Image size={14} /> Image
            </button>
            <button
              className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium transition hover:border-[#a855f7] hover:text-[#a855f7]"
              type="button"
            >
              <FileText size={14} /> PDF
            </button>
            <button
              className="flex items-center gap-1.5 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium transition hover:border-[#a855f7] hover:text-[#a855f7]"
              type="button"
            >
              <Link2 size={14} /> Link
            </button>
            <input ref={fileInputRef} accept="image/*,.pdf" className="hidden" multiple type="file" />
          </div>

          {/* Post Answer Button */}
          <button
            className="flex items-center gap-2 rounded-full bg-[#a855f7] px-6 py-2.5 text-[14px] font-bold text-white shadow-lg shadow-[#a855f7]/25 transition hover:bg-[#9333ea] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!newAnswerContent.trim() || isSubmittingAnswer}
            type="submit"
          >
            <SendHorizontal size={16} />
            {isSubmittingAnswer ? 'Posting...' : 'Post Answer'}
          </button>
        </div>
      </form>

      <ConfirmDeleteModal
        isOpen={!!deletingAnswerId}
        title="Delete Answer"
        message="Are you sure you want to delete this answer? This action cannot be undone."
        isLoading={isDeletingAnswer}
        onConfirm={confirmDeleteAnswer}
        onClose={() => setDeletingAnswerId(null)}
      />
    </div>
  )
}
