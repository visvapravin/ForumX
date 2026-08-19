import { useState, useEffect, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { RefreshCw, ArrowLeft, CheckCircle2, XCircle, MessageSquare } from 'lucide-react'
import {
  fetchTicketsByStatus,
  fetchTicket,
  ticketService,
  type SupportTicket,
} from '../../services/ticketService'
import { SupportDeskChat } from '../../components/chat/SupportDeskChat'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'
import { routePaths } from '../../routes/routePaths'

export const OpenConversationsPage = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const authUser = useAuthStore((state) => state.user)
  const user = authUser || tokenStorage.getUser()
  const currentUserId = user?.userId ?? user?.id ?? null
  const moderatorName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.displayName ||
    user?.username ||
    'Moderator'

  // ── State ────────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<SupportTicket[]>([])
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // ── Load open conversations (IN_PROGRESS) ────────────────────────────────
  const loadConversations = useCallback(async () => {
    const list = await fetchTicketsByStatus('IN_PROGRESS')
    setConversations(list)
    setIsLoading(false)
    return list
  }, [])

  useEffect(() => {
    const init = async () => {
      const list = await loadConversations()

      // If ticketId query param is set, open that ticket workspace immediately
      const searchParams = new URLSearchParams(location.search)
      const ticketIdParam = searchParams.get('ticketId')
      if (ticketIdParam) {
        const found = list.find((t) => String(t.id) === String(ticketIdParam))
        if (found) {
          openWorkspace(found)
        } else {
          const t = await fetchTicket(ticketIdParam)
          if (t) openWorkspace(t)
        }
      }
    }

    init()
    // Only poll when the list view is active (not inside a workspace)
    if (!activeTicket) {
      const timer = setInterval(loadConversations, 5000)
      return () => clearInterval(timer)
    }
  }, [location.search, loadConversations, activeTicket])

  // ── Open a ticket workspace ──────────────────────────────────────────
  // joinChatRoom is handled inside SupportDeskChat on mount — no need to duplicate here
  const openWorkspace = (ticket: SupportTicket) => {
    setActiveTicket(ticket)
  }

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadConversations()
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const handleResolve = async () => {
    if (!activeTicket) return
    const updated = await ticketService.resolveTicket(activeTicket.id)
    if (updated) setActiveTicket(updated)
    loadConversations()
  }

  const handleClose = async () => {
    if (!activeTicket) return
    await ticketService.closeTicket(activeTicket.id)
    setConversations((prev) => prev.filter((t) => String(t.id) !== String(activeTicket.id)))
    setActiveTicket(null)
    navigate(routePaths.moderatorClosed, { replace: true })
    loadConversations()
  }

  const handleBackToQueue = () => {
    setActiveTicket(null)
    navigate(routePaths.moderatorOpen, { replace: true })
  }

  /* ── 1. Workspace Room (Chat View) ──────────────────────────────────────── */
  if (activeTicket) {
    return (
      <div className="-m-8 flex flex-col h-[calc(100vh-56px)] bg-[var(--bg-base)] transition-colors duration-200">
        {/* Top Room Action Bar */}
        <div className="h-12 border-b border-[var(--border-color)] bg-[var(--bg-navbar)] px-6 flex items-center justify-between select-none shrink-0">
          <div className="flex items-center gap-3 text-xs">
            <button
              className="flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold transition"
              type="button"
              onClick={handleBackToQueue}
            >
              <ArrowLeft size={14} />
              Open Queue
            </button>

            <span className="text-[var(--border-color)]">|</span>
            <span className="font-bold text-[var(--text-secondary)]">Ticket #{activeTicket.id}</span>
            <span
              className={[
                'rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase',
                activeTicket.status === 'RESOLVED'
                  ? 'bg-[#10b981]/20 text-[#10b981]'
                  : activeTicket.status === 'CLOSED'
                  ? 'bg-slate-500/20 text-slate-400'
                  : 'bg-[#2563eb]/20 text-[#3b82f6]',
              ].join(' ')}
            >
              {activeTicket.status === 'RESOLVED' ? 'RESOLVED' : activeTicket.status === 'CLOSED' ? 'CLOSED' : 'IN PROGRESS'}
            </span>
            <span className="font-bold text-[var(--text-primary)] tracking-wide line-clamp-1">
              {activeTicket.subject}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 text-xs">
            <button
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shadow-sm"
              type="button"
              onClick={handleBackToQueue}
            >
              ← Leave Room
            </button>

            {activeTicket.status === 'IN_PROGRESS' && (
              <button
                className="flex items-center gap-1 rounded-xl border border-[#10b981]/40 bg-[#10b981]/10 px-3.5 py-1.5 font-bold text-[#10b981] hover:bg-[#10b981]/20 transition shadow-sm"
                type="button"
                onClick={handleResolve}
              >
                <CheckCircle2 size={13} />
                Resolve Ticket
              </button>
            )}

            {activeTicket.status === 'RESOLVED' && (
              <button
                className="flex items-center gap-1 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-3.5 py-1.5 font-bold text-[#ef4444] hover:bg-[#ef4444]/20 transition shadow-sm animate-pulse"
                type="button"
                onClick={handleClose}
              >
                <XCircle size={13} />
                Close Ticket &amp; Archive →
              </button>
            )}
          </div>
        </div>

        {/* Embedded WhatsApp-Style Chat Container */}
        <div className="flex-1 overflow-hidden">
          <SupportDeskChat
            key={activeTicket.id}
            currentUserId={currentUserId}
            currentUserName={moderatorName}
            ticket={activeTicket}
            userRole="moderator"
            onLeaveWorkspace={handleBackToQueue}
          />
        </div>
      </div>
    )
  }

  /* ── 2. List View of Open Conversations ─────────────────────────────────── */
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Open Support Conversations
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Active support conversations currently in progress.
          </p>
        </div>

        <button
          className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] shadow-sm"
          type="button"
          onClick={handleRefresh}
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Ticket Cards List or Skeleton */}
      <div className="space-y-4">
        {isLoading ? (
          // Skeleton placeholders during initial fetch
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4 shadow-sm animate-pulse"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-3 w-8 rounded-full bg-[var(--bg-hover)]" />
                  <div className="h-4 w-20 rounded-full bg-[var(--bg-hover)]" />
                  <div className="h-4 w-16 rounded-full bg-[var(--bg-hover)]" />
                </div>
                <div className="h-7 w-32 rounded-xl bg-[var(--bg-hover)]" />
              </div>
              <div className="space-y-2">
                <div className="h-5 w-2/3 rounded bg-[var(--bg-hover)]" />
                <div className="h-3 w-full rounded bg-[var(--bg-hover)]" />
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-4">
                <div className="h-3 w-32 rounded bg-[var(--bg-hover)]" />
                <div className="h-3 w-40 rounded bg-[var(--bg-hover)]" />
              </div>
            </div>
          ))
        ) : conversations.length > 0 ? (
          conversations.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4 transition hover:border-[#2563eb] shadow-sm duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-bold text-[var(--text-muted)">#{t.id}</span>
                  <span className="rounded-full bg-[#2563eb]/20 px-2.5 py-0.5 text-[10px] font-black text-[#3b82f6]">
                    IN PROGRESS
                  </span>
                  <span className="rounded-full bg-[#b45309]/20 px-2 py-0.5 text-[10px] font-black text-[#f59e0b]">
                    ✦ {t.priority}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="rounded-xl bg-[#7c3aed] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#6d28d9] shadow-md"
                    type="button"
                    onClick={() => openWorkspace(t)}
                  >
                    Open Workspace →
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">{t.subject}</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-1">{t.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-color)] pt-4 text-xs text-[var(--text-secondary)]">
                <span>👤 Customer: {t.userName || 'Customer'}</span>
                <span>⊙ Lead Moderator: {t.assignedModerator || moderatorName}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center shadow-sm">
            <MessageSquare size={32} className="mx-auto mb-3 text-[var(--text-muted)] opacity-40" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">No active conversations</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">All open conversations in progress will appear here.</p>
          </div>
        )}
      </div>
    </div>
  )
}
