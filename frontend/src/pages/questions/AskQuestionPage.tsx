import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Paperclip, Image, FileText, Link2, Users } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { questionService } from '../../services/questionService'
import { communityService } from '../../services/communityService'

export const AskQuestionPage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | undefined>(undefined)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [titleError, setTitleError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: communities = [] } = useQuery({
    queryKey: ['communities'],
    queryFn: () => communityService.getAllCommunities(),
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTitleError('')
    setSubmitError('')

    if (!title.trim()) {
      setTitleError('Question title is required.')
      return
    }

    setIsSubmitting(true)
    try {
      await questionService.createQuestion({
        title: title.trim(),
        description: description.trim() || title.trim(),
        communityId: selectedCommunityId,
      })
      await queryClient.invalidateQueries({ queryKey: ['questions'] })
      await queryClient.invalidateQueries({ queryKey: ['communityQuestions'] })
      await queryClient.refetchQueries({ queryKey: ['questions', 'feed'] })
      navigate(routePaths.dashboard)
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to submit question. Please try again.'
      setSubmitError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-[780px] px-4 pb-16">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="mb-6 flex items-center gap-3">
        <button
          aria-label="Go back"
          className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          type="button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4">

        {/* ── Choose Community (Optional) ───────────────────────── */}
        <div className="rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                <Users size={16} className="text-[#2563eb]" /> Post to Community
              </span>
              <span className="text-[12px] font-medium text-[var(--text-muted)]">Optional</span>
            </div>
            <select
              className="mt-3 w-full rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] outline-none transition focus:border-[#2563eb]"
              value={selectedCommunityId || ''}
              onChange={(e) => setSelectedCommunityId(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">General Feed (No Community Tag)</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  ⚡ {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* ── Question Title ──────────────────────────────────────── */}
        <div className="rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <label className="block">
            <span className="text-[14px] font-semibold text-[var(--text-primary)]">
              Question Title <span className="text-[#ef4444]">*</span>
            </span>
            <input
              className={[
                'mt-3 w-full rounded-[10px] border bg-[var(--bg-surface)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20',
                titleError ? 'border-[#ef4444]' : 'border-[var(--border-color)]',
              ].join(' ')}
              placeholder="e.g. How do I center a div in CSS?"
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setTitleError('') }}
            />
            {titleError ? (
              <p className="mt-1.5 text-[12px] text-[#ef4444]">{titleError}</p>
            ) : (
              <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
                Be specific and clear. Imagine you are asking a question to another person.
              </p>
            )}
          </label>
        </div>

        {/* ── Question Description ────────────────────────────────── */}
        <div className="rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <label className="block">
            <span className="text-[14px] font-semibold text-[var(--text-primary)]">
              Question Description
            </span>
            <textarea
              className="mt-3 min-h-[140px] w-full resize-y rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              placeholder="Describe your question in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
        </div>

        {/* ── Attachments ─────────────────────────────────────────── */}
        <div className="rounded-[14px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">Attachments</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Paperclip className="text-[var(--text-muted)]" size={16} />

            <button
              className="flex items-center gap-1.5 rounded-[8px] border border-[var(--border-color)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition hover:border-[#2563eb] hover:text-[#2563eb]"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Image size={13} />
              Image
            </button>

            <button
              className="flex items-center gap-1.5 rounded-[8px] border border-[var(--border-color)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition hover:border-[#2563eb] hover:text-[#2563eb]"
              type="button"
            >
              <FileText size={13} />
              PDF
            </button>

            <button
              className="flex items-center gap-1.5 rounded-[8px] border border-[var(--border-color)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] transition hover:border-[#2563eb] hover:text-[#2563eb]"
              type="button"
            >
              <Link2 size={13} />
              Link
            </button>

            <input ref={fileInputRef} accept="image/*,.pdf" className="hidden" multiple type="file" />
          </div>
        </div>

        {/* ── Actions ─────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {submitError ? (
            <p className="mr-auto text-[12px] text-[#ef4444]">{submitError}</p>
          ) : null}
          <button
            className="rounded-full px-6 py-2 text-[14px] font-semibold text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)]"
            type="button"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>

          <button
            className="flex items-center gap-2 rounded-full bg-[#2563eb] px-6 py-2 text-[14px] font-bold text-white shadow-[0_4px_14px_rgba(124,58,237,0.35)] transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Question'}
          </button>
        </div>

      </form>
    </div>
  )
}
