import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Users, Check, Sparkles, X, Globe, Eye, Lock, ShieldAlert, MessageCircle } from 'lucide-react'
import { communityService } from '../../services/communityService'
import type { CommunityResponse } from '../../services/communityService'
import { CommunityLiveChatModal } from '../../components/communities/CommunityLiveChatModal'
import { useAuthStore } from '../../store/authStore'

type CategoryItem = {
  id: string
  name: string
  icon: string
}

const CATEGORY_TOPICS: CategoryItem[] = [
  { id: 'anime', name: 'Anime & Cosplay', icon: '🍣' },
  { id: 'art', name: 'Art', icon: '🧑‍🎨' },
  { id: 'business', name: 'Business & Finance', icon: '💵' },
  { id: 'collectibles', name: 'Collectibles & Other Hobbies', icon: '🧩' },
  { id: 'education', name: 'Education & Career', icon: '👨‍🏫' },
  { id: 'fashion', name: 'Fashion & Beauty', icon: '💎' },
  { id: 'food', name: 'Food & Drinks', icon: '🍔' },
  { id: 'games', name: 'Games', icon: '🎮' },
  { id: 'health', name: 'Health', icon: '💖' },
  { id: 'home', name: 'Home & Garden', icon: '🏡' },
  { id: 'humanities', name: 'Humanities & Law', icon: '📜' },
  { id: 'identity', name: 'Identity & Relationships', icon: '🌈' },
  { id: 'culture', name: 'Internet Culture', icon: '🙋' },
  { id: 'movies', name: 'Movies & TV', icon: '🎬' },
  { id: 'music', name: 'Music', icon: '🎶' },
  { id: 'nature', name: 'Nature & Outdoors', icon: '🌿' },
  { id: 'news', name: 'News & Politics', icon: '📰' },
  { id: 'places', name: 'Places & Travel', icon: '🌐' },
  { id: 'pop', name: 'Pop Culture', icon: '✨' },
  { id: 'qna', name: 'Q&As & Stories', icon: '✏️' },
  { id: 'reading', name: 'Reading & Writing', icon: '📖' },
  { id: 'sciences', name: 'Sciences', icon: '🧪' },
  { id: 'spooky', name: 'Spooky', icon: '💀' },
  { id: 'sports', name: 'Sports', icon: '🏅' },
  { id: 'tech', name: 'Technology', icon: '🔮' },
  { id: 'vehicles', name: 'Vehicles', icon: '🚗' },
  { id: 'wellness', name: 'Wellness', icon: '🧘' },
]

export const CommunitiesPage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.user)

  const { data: communities = [], isLoading } = useQuery({
    queryKey: ['communities'],
    queryFn: () => communityService.getAllCommunities(),
  })

  const [activeTab, setActiveTab] = useState<'discover' | 'my'>('discover')
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeChatCommunity, setActiveChatCommunity] = useState<CommunityResponse | null>(null)

  // ── Modal State ──────────────────────────────────────────
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('Technology')
  const [topicIcon, setTopicIcon] = useState('🔮')
  const [communityType, setCommunityType] = useState<'PUBLIC' | 'RESTRICTED' | 'PRIVATE'>('PUBLIC')
  const [isMature, setIsMature] = useState(false)
  const [bannerColor, setBannerColor] = useState('from-[#3b82f6] to-[#60a5fa]')
  const [customIcon, setCustomIcon] = useState('')

  const toggleJoinMutation = useMutation({
    mutationFn: (id: number) => communityService.toggleJoin(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['communities'] })
      if (updated?.id) {
        queryClient.invalidateQueries({ queryKey: ['community', updated.id] })
      }
      queryClient.refetchQueries({ queryKey: ['communities'] })
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: {
      name: string
      category: string
      description: string
      icon: string
      bannerColor: string
      type: string
      isMature: boolean
    }) => communityService.createCommunity(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communities'] })
      queryClient.refetchQueries({ queryKey: ['communities'] })
      resetModal()
      setActiveTab('discover')
    },
    onError: (err: any) => {
      console.error('Failed to create community:', err)
      // Even if API fails or backend error, close modal cleanly
      resetModal()
    },
  })

  const resetModal = () => {
    setIsModalOpen(false)
    setName('')
    setDescription('')
    setSelectedTopic('Technology')
    setTopicIcon('🔮')
    setCommunityType('PUBLIC')
    setIsMature(false)
    setCustomIcon('')
  }

  const handleCreateSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!name.trim()) return

    createMutation.mutate({
      name: name.trim(),
      category: selectedTopic,
      description: description.trim() || `A community for ${selectedTopic} discussions and questions.`,
      icon: customIcon.trim() || topicIcon || '⚡',
      bannerColor,
      type: communityType,
      isMature,
    })
  }

  const filteredCommunities = communities.filter((c) => {
    if (activeTab === 'my' && !c.joined) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      return c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">

      {/* ── Page Header ────────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-6">
        <div className="flex items-center gap-3.5">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#2563eb] to-[#60a5fa] text-white shadow-lg shadow-[#2563eb]/25">
            <Users size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)]">Communities</h1>
            <p className="text-[13px] font-medium text-[var(--text-muted)]">
              Discover, join, or create groups around your favorite topics.
            </p>
          </div>
        </div>

        <button
          className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#2563eb] px-5 text-[14px] font-bold text-white shadow-md shadow-[#2563eb]/20 transition hover:bg-[#1d4ed8] active:scale-95"
          type="button"
          onClick={() => {
            resetModal()
            setIsModalOpen(true)
          }}
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Create Community</span>
        </button>
      </div>

      {/* ── Tabs & Search ──────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex rounded-2xl bg-[var(--bg-surface)] p-1 border border-[var(--border-color)]">
          <button
            className={[
              'rounded-xl px-5 py-2 text-[13px] font-bold transition-all duration-200',
              activeTab === 'discover'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('discover')}
          >
            Discover ({communities.length})
          </button>
          <button
            className={[
              'rounded-xl px-5 py-2 text-[13px] font-bold transition-all duration-200',
              activeTab === 'my'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
            type="button"
            onClick={() => setActiveTab('my')}
          >
            Joined ({communities.filter((c) => c.joined).length})
          </button>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={16} />
          <input
            className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-4 text-[13px] font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/10"
            placeholder="Search communities..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* ── Communities Grid ─────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="size-8 animate-spin rounded-full border-3 border-[#2563eb] border-t-transparent" />
          <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">Loading communities...</p>
        </div>
      ) : filteredCommunities.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCommunities.map((c) => {
            const isAuthor = Boolean(
              c.isAuthor ||
              (currentUser?.userId && c.creatorId && Number(currentUser.userId) === Number(c.creatorId))
            )
            return (
              <div
                key={c.id}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-1 hover:border-[#2563eb]/40 hover:shadow-[0_16px_40px_rgba(0,0,0,0.08)] cursor-pointer"
                onClick={() => navigate(`/communities/${c.id}`)}
              >
                <div className={`h-20 w-full bg-gradient-to-r ${c.bannerColor || 'from-[#3b82f6] to-[#60a5fa]'} relative p-4 flex justify-between items-start`}>
                  <span className="rounded-full bg-black/25 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white border border-white/20">
                    {c.category}
                  </span>
                  {isAuthor ? (
                    <span className="flex items-center gap-1 rounded-full bg-[#3b82f6] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      👑 Author
                    </span>
                  ) : c.joined ? (
                    <span className="flex items-center gap-1 rounded-full bg-[#22c55e] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      <Check size={12} strokeWidth={3} /> Member
                    </span>
                  ) : null}
                </div>

              <div className="relative px-5 pt-0 pb-5 flex-1 flex flex-col justify-between">
                <div className="-mt-8 mb-3 flex size-14 items-center justify-center rounded-2xl border-4 border-[var(--bg-surface)] bg-[var(--bg-card)] text-2xl shadow-md transition-transform group-hover:scale-105">
                  {c.icon || '⚡'}
                </div>

                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-[#2563eb] transition-colors">
                    {c.name}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-muted)] line-clamp-2">
                    {c.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                      <Users size={14} className="text-[#2563eb]" />
                      <span>{c.membersCount.toLocaleString()}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveChatCommunity(c)}
                      className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[#2563eb] hover:text-[#2563eb]"
                      title="Open Community Live Chat"
                    >
                      <MessageCircle size={13} className="text-[#2563eb]" />
                      <span>Chat</span>
                    </button>
                  </div>

                  {isAuthor ? (
                    <span className="flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold bg-[#3b82f6]/10 text-[#3b82f6] border border-[#3b82f6]/30">
                      Author
                    </span>
                  ) : (
                    <button
                      className={[
                        'flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all duration-200 active:scale-95',
                        c.joined
                          ? 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[#ef4444]/10 hover:border-[#ef4444]/30 hover:text-[#ef4444]'
                          : c.pendingApproval
                            ? 'bg-[#eab308]/10 text-[#eab308] border border-[#eab308]/30 hover:bg-[#eab308]/20'
                            : 'bg-[#2563eb] text-white shadow-md shadow-[#2563eb]/20 hover:bg-[#1d4ed8]',
                      ].join(' ')}
                      type="button"
                      onClick={() => toggleJoinMutation.mutate(c.id)}
                    >
                      {c.joined ? (
                        'Leave'
                      ) : c.pendingApproval ? (
                        'Requested'
                      ) : c.type === 'PRIVATE' ? (
                        'Request to Join'
                      ) : (
                        'Join'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-color)] bg-[var(--bg-surface)] px-6 py-16 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-muted)] shadow-sm">
            <Sparkles size={26} />
          </div>
          <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">No communities found</h3>
          <p className="mt-1.5 max-w-sm text-[13px] text-[var(--text-muted)]">
            {activeTab === 'my'
              ? "You haven't joined any communities yet. Switch to Discover tab to find your favorite developer groups."
              : "No communities matched your filters. Click Create Community to start a new one!"}
          </p>
        </div>
      )}

      {/* ── Reddit-Style Create Community Modal ────────────────────── */}
      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 sm:p-7 text-[var(--text-primary)] shadow-2xl animate-in zoom-in-95 duration-200 transition-colors duration-200">

            {/* Top Close Button */}
            <button
              className="absolute right-5 top-5 flex size-9 items-center justify-center rounded-full bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition border border-[var(--border-color)]"
              type="button"
              onClick={resetModal}
            >
              <X size={20} />
            </button>

            <form onSubmit={handleCreateSubmit}>
              {/* Header */}
              <div>
                <h2 className="text-2xl font-black tracking-tight text-[var(--text-primary)]">Tell us about your community</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  A name, description, and topic help people discover your community.
                </p>
              </div>

              {/* 1. Name & Description */}
              <div className="mt-6 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">Community Name *</label>
                  <div className="relative">
                    <input
                      autoFocus
                      required
                      maxLength={25}
                      className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20 transition"
                      placeholder="Community name *"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <span className="absolute right-4 bottom-2.5 text-[11px] font-semibold text-[var(--text-muted)]">
                      {name.length}/25
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">Description *</label>
                  <div className="relative">
                    <textarea
                      maxLength={500}
                      className="w-full rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] p-4 text-xs font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20 transition resize-none h-24"
                      placeholder="Description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                    <span className="absolute right-4 bottom-2 text-[11px] font-semibold text-[var(--text-muted)]">
                      {description.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. What will your community be about? (Topic Pills) */}
              <div className="mt-6 border-t border-[var(--border-color)] pt-5">
                <h3 className="text-base font-bold text-[var(--text-primary)]">What will your community be about?</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Choose a topic to help people discover your community</p>

                <div className="mt-3.5 max-h-[180px] overflow-y-auto pr-1">
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_TOPICS.map((t) => {
                      const isSelected = selectedTopic === t.name
                      return (
                        <button
                          key={t.id}
                          className={[
                            'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all duration-150 active:scale-95',
                            isSelected
                              ? 'border-[#3b82f6] bg-[#3b82f6] text-white shadow-md shadow-[#3b82f6]/30'
                              : 'border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                          ].join(' ')}
                          type="button"
                          onClick={() => {
                            setSelectedTopic(t.name)
                            setTopicIcon(t.icon)
                          }}
                        >
                          <span className="text-sm">{t.icon}</span>
                          <span>{t.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* 3. What kind of community is this? (Privacy Options) */}
              <div className="mt-6 border-t border-[var(--border-color)] pt-5">
                <h3 className="text-base font-bold text-[var(--text-primary)]">What kind of community is this?</h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Decide who can view and contribute in your community. Only public communities show up in search.
                </p>

                <div className="mt-4 space-y-2.5">
                  {/* Public */}
                  <label
                    className={[
                      'flex items-start gap-3 rounded-2xl border p-3 transition cursor-pointer',
                      communityType === 'PUBLIC' ? 'border-[#3b82f6] bg-[#3b82f6]/10' : 'border-[var(--border-color)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <input
                      checked={communityType === 'PUBLIC'}
                      className="mt-1 size-4 accent-[#3b82f6]"
                      name="communityType"
                      type="radio"
                      onChange={() => setCommunityType('PUBLIC')}
                    />
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <Globe size={15} className="text-[#3b82f6]" /> Public
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Anyone can view, post, and comment to this community
                      </p>
                    </div>
                  </label>

                  {/* Restricted */}
                  <label
                    className={[
                      'flex items-start gap-3 rounded-2xl border p-3 transition cursor-pointer',
                      communityType === 'RESTRICTED' ? 'border-[#3b82f6] bg-[#3b82f6]/10' : 'border-[var(--border-color)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <input
                      checked={communityType === 'RESTRICTED'}
                      className="mt-1 size-4 accent-[#3b82f6]"
                      name="communityType"
                      type="radio"
                      onChange={() => setCommunityType('RESTRICTED')}
                    />
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <Eye size={15} className="text-[#eab308]" /> Restricted
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Anyone can view, but only approved users can contribute
                      </p>
                    </div>
                  </label>

                  {/* Private */}
                  <label
                    className={[
                      'flex items-start gap-3 rounded-2xl border p-3 transition cursor-pointer',
                      communityType === 'PRIVATE' ? 'border-[#3b82f6] bg-[#3b82f6]/10' : 'border-[var(--border-color)] bg-[var(--bg-input)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <input
                      checked={communityType === 'PRIVATE'}
                      className="mt-1 size-4 accent-[#3b82f6]"
                      name="communityType"
                      type="radio"
                      onChange={() => setCommunityType('PRIVATE')}
                    />
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                        <Lock size={15} className="text-[#ef4444]" /> Private
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Only approved users can view and contribute
                      </p>
                    </div>
                  </label>

                  {/* Mature (18+) Toggle */}
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
                    <div className="flex items-center gap-2">
                      <ShieldAlert size={16} className="text-[#ec4899]" />
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">Mature (18+)</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">Users must be over 18 to view and contribute</div>
                      </div>
                    </div>
                    <button
                      className={[
                        'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
                        isMature ? 'bg-[#3b82f6]' : 'bg-[var(--border-color)]',
                      ].join(' ')}
                      type="button"
                      onClick={() => setIsMature((v) => !v)}
                    >
                      <span
                        className={[
                          'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                          isMature ? 'translate-x-5' : 'translate-x-0',
                        ].join(' ')}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="mt-7 flex items-center justify-end gap-3 border-t border-[var(--border-color)] pt-4">
                <button
                  className="rounded-full bg-[var(--bg-input)] border border-[var(--border-color)] px-6 py-2.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                  type="button"
                  onClick={resetModal}
                >
                  Cancel
                </button>

                <button
                  disabled={!name.trim() || createMutation.isPending}
                  className="rounded-full bg-[#2563eb] px-7 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#1d4ed8] transition active:scale-95 disabled:opacity-40 cursor-pointer"
                  type="submit"
                  onClick={(e) => handleCreateSubmit(e)}
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Community'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* ── Community Live Chat Modal ─────────────────────────────── */}
      {activeChatCommunity ? (
        <CommunityLiveChatModal
          community={activeChatCommunity}
          isOpen={Boolean(activeChatCommunity)}
          onClose={() => setActiveChatCommunity(null)}
          onJoinClick={() => {
            toggleJoinMutation.mutate(activeChatCommunity.id)
          }}
        />
      ) : null}
    </div>
  )
}
