import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Send, MessageCircle, Lock, Users, Sparkles } from 'lucide-react'
import { communityService } from '../../services/communityService'
import type { CommunityResponse } from '../../services/communityService'
import { UserAvatar } from '../dashboard/UserAvatar'
import { useAuthStore } from '../../store/authStore'

type Props = {
  community: CommunityResponse
  isOpen: boolean
  onClose: () => void
  onJoinClick?: () => void
}

const formatTime = (createdAt: string): string => {
  if (!createdAt) return ''
  const date = new Date(createdAt)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const CommunityLiveChatModal = ({ community, isOpen, onClose, onJoinClick }: Props) => {
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((state) => state.user)
  const [inputText, setInputText] = useState('')
  const chatBottomRef = useRef<HTMLDivElement>(null)

  const isMemberOrAuthor = Boolean(community.joined || community.isAuthor)

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['communityLiveChat', community.id],
    queryFn: () => communityService.getCommunityChatMessages(community.id),
    enabled: isOpen && isMemberOrAuthor,
    refetchInterval: 2500, // Poll every 2.5s for live message updates
  })

  const sendMutation = useMutation({
    mutationFn: (content: string) => communityService.sendCommunityChatMessage(community.id, content),
    onSuccess: (newMsg) => {
      setInputText('')
      queryClient.setQueryData(['communityLiveChat', community.id], (old: any[] = []) => [...old, newMsg])
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    },
  })

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages.length])

  if (!isOpen) return null

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || sendMutation.isPending) return
    sendMutation.mutate(inputText.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="flex h-[580px] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* ── Modal Header ────────────────────────────────────────────── */}
        <div className={`flex items-center justify-between border-b border-[var(--border-color)] bg-gradient-to-r ${community.bannerColor || 'from-[#3b82f6] to-[#60a5fa]'} px-6 py-4 text-white`}>
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-white/20 text-2xl backdrop-blur-md border border-white/30">
              {community.icon || '⚡'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight">{community.name}</h3>
                <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur-md">
                  <MessageCircle size={10} /> Live Chat
                </span>
              </div>
              <p className="text-[12px] font-semibold opacity-90 flex items-center gap-1 mt-0.5">
                <Users size={12} /> {community.membersCount.toLocaleString()} members
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-black/20 hover:bg-black/40 text-white transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Chat Messages Body ──────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[var(--bg-surface)]">
          {!isMemberOrAuthor ? (
            <div className="flex h-full flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-[#2563eb]/10 text-[#2563eb]">
                <Lock size={32} />
              </div>
              <div>
                <h4 className="text-base font-bold text-[var(--text-primary)]">Members-Only Live Chat</h4>
                <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-xs">
                  Join <strong>{community.name}</strong> to chat live with community members and the author!
                </p>
              </div>
              {onJoinClick ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onJoinClick()
                  }}
                  className="rounded-2xl bg-[#2563eb] px-6 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#1d4ed8] transition"
                >
                  Join Community to Chat
                </button>
              ) : null}
            </div>
          ) : isLoading ? (
            <div className="flex h-full items-center justify-center">
              <div className="size-7 animate-spin rounded-full border-3 border-[#2563eb] border-t-transparent" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center p-6 space-y-3 text-[var(--text-muted)]">
              <div className="flex size-12 items-center justify-center rounded-full bg-[var(--bg-card)]">
                <Sparkles size={22} />
              </div>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">No chat messages yet</p>
              <p className="text-[11px]">Be the first member to say hello in <strong>{community.name}</strong> live chat!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = currentUser?.username && msg.senderUsername && currentUser.username.toLowerCase() === msg.senderUsername.toLowerCase()

              return (
                <div key={msg.id} className={`flex items-start gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}>
                  <UserAvatar name={msg.senderName} size="sm" />
                  <div className={`max-w-[78%] space-y-1 ${isMine ? 'items-end text-right' : ''}`}>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] px-1">
                      <span className="font-bold text-[var(--text-secondary)]">{msg.senderName}</span>
                      <span>•</span>
                      <span>{formatTime(msg.createdAt)}</span>
                    </div>
                    <div
                      className={`inline-block rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed break-words ${
                        isMine
                          ? 'bg-[#2563eb] text-white font-medium rounded-tr-xs shadow-sm'
                          : 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-tl-xs shadow-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              )
            })
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* ── Chat Footer Input Form ──────────────────────────────────── */}
        {isMemberOrAuthor ? (
          <form onSubmit={handleSend} className="border-t border-[var(--border-color)] bg-[var(--bg-card)] p-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Chat in ${community.name}...`}
                className="flex-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || sendMutation.isPending}
                className="flex size-10 items-center justify-center rounded-2xl bg-[#2563eb] text-white shadow-md transition hover:bg-[#1d4ed8] disabled:opacity-40"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  )
}
