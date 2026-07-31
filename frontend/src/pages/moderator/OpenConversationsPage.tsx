import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCw, ArrowLeft, Send, CheckCircle2, XCircle, UserCheck } from 'lucide-react'
import { ticketService, subscribeTickets, sendTypingStatus, subscribeTyping, checkUserOnlineStatus, pollTicketFromBackend, pollAllTicketsFromBackend, type SupportTicket } from '../../services/ticketService'
import { useAuthStore } from '../../store/authStore'

export const OpenConversationsPage = () => {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const moderatorName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.displayName || user?.username || 'moderator_a'

  const [conversations, setConversations] = useState<SupportTicket[]>([])
  const [activeWorkspaceTicket, setActiveWorkspaceTicket] = useState<SupportTicket | null>(null)
  const [replyText, setReplyText] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isUserTyping, setIsUserTyping] = useState(false)
  const [isCustomerOnline, setIsCustomerOnline] = useState(false)

  const refreshList = async () => {
    // Pull all tickets from backend (cross-browser)
    const list = await pollAllTicketsFromBackend()
    const openList = list.filter((t) => {
      const s = (t.status || '').toString().trim().toUpperCase()
      if (s === 'CLOSED' || s === 'WAITING') return false
      return s === 'IN_PROGRESS' || s === 'RESOLVED' || (Boolean(t.assignedModerator) && s !== 'WAITING')
    })
    setConversations(openList)

    const searchParams = new URLSearchParams(location.search)
    const ticketIdParam = searchParams.get('ticketId')

    if (ticketIdParam) {
      const found = openList.find((t) => t.id === ticketIdParam)
      if (found) {
        setActiveWorkspaceTicket(found)
      } else {
        setActiveWorkspaceTicket(null)
      }
    } else if (activeWorkspaceTicket) {
      const updated = openList.find((t) => t.id === activeWorkspaceTicket.id)
      if (updated) {
        setActiveWorkspaceTicket(updated)
      } else {
        setActiveWorkspaceTicket(null)
      }
    }
  }

  // Poll the active ticket directly from backend every 400ms (cross-browser live chat)
  useEffect(() => {
    const ticketId = activeWorkspaceTicket?.id || new URLSearchParams(location.search).get('ticketId')
    if (!ticketId || !activeWorkspaceTicket) return

    const poll = async () => {
      const fresh = await pollTicketFromBackend(ticketId)
      if (fresh) {
        const s = (fresh.status || '').toString().trim().toUpperCase()
        if (s === 'CLOSED') {
          setActiveWorkspaceTicket(null)
          navigate(routePaths.moderatorOpen, { replace: true })
        } else {
          setActiveWorkspaceTicket(fresh)
        }
      }
    }
    poll()
    const timer = setInterval(poll, 400)
    return () => clearInterval(timer)
  }, [location.search, activeWorkspaceTicket?.id])

  // Poll all tickets for the conversations list every 400ms
  useEffect(() => {
    refreshList()
    const timer = setInterval(refreshList, 400)
    const unsubscribe = subscribeTickets(refreshList)
    return () => {
      clearInterval(timer)
      unsubscribe()
    }
  }, [location.search])

  // Poll presence from backend every 1 second (cross-browser)
  useEffect(() => {
    const email = activeWorkspaceTicket?.userEmail
    if (!email) return
    const check = async () => {
      const online = await checkUserOnlineStatus(email)
      setIsCustomerOnline(online)
    }
    check()
    const timer = setInterval(check, 1000)
    return () => clearInterval(timer)
  }, [activeWorkspaceTicket?.userEmail])

  // Subscribe to typing from user via backend polling + BroadcastChannel
  useEffect(() => {
    const ticketId = activeWorkspaceTicket?.id
    if (!ticketId) return
    const unsubscribe = subscribeTyping(ticketId, 'user', (isTyping) => {
      setIsUserTyping(isTyping)
    })
    return () => unsubscribe()
  }, [activeWorkspaceTicket?.id])

  const handleRefresh = () => {
    setIsRefreshing(true)
    refreshList()
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const handleSendReply = async () => {
    if (!replyText.trim() || !activeWorkspaceTicket) return
    setReplyText('')
    const updated = await ticketService.addReply(activeWorkspaceTicket.id, replyText.trim(), 'moderator', moderatorName)
    if (updated) setActiveWorkspaceTicket(updated)
    refreshList()
  }

  const handleLeaveRoom = () => {
    setActiveWorkspaceTicket(null)
    navigate(routePaths.moderator, { replace: true })
  }

  const handleBackToQueue = () => {
    setActiveWorkspaceTicket(null)
    navigate(routePaths.moderatorOpen, { replace: true })
  }

  const handleResolve = async () => {
    if (!activeWorkspaceTicket) return
    const ticketId = activeWorkspaceTicket.id
    const updated = await ticketService.resolveTicket(ticketId)
    if (updated) {
      setActiveWorkspaceTicket(updated)
    } else {
      setActiveWorkspaceTicket({
        ...activeWorkspaceTicket,
        status: 'RESOLVED' as any,
      })
    }
    await refreshList()
  }

  const handleClose = async () => {
    if (!activeWorkspaceTicket) return
    const ticketId = activeWorkspaceTicket.id
    await ticketService.closeTicket(ticketId)
    setActiveWorkspaceTicket(null)
    setConversations((prev) => prev.filter((t) => t.id !== ticketId))
    navigate(routePaths.moderatorOpen, { replace: true })
    await refreshList()
  }

  /* ── 1. If Workspace Room is Opened (Image 4 Design) ───────────────────── */
  if (activeWorkspaceTicket) {
    return (
      <div className="-m-8 flex flex-col h-[calc(100vh-56px)] bg-[var(--bg-base)] transition-colors duration-200">
        {/* Top Room Navigation Bar */}
        <div className="h-[52px] border-b border-[var(--border-color)] bg-[var(--bg-navbar)] px-6 flex items-center justify-between select-none transition-colors duration-200">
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
            <span className="font-bold text-[var(--text-secondary)]">Ticket {activeWorkspaceTicket.id}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
              activeWorkspaceTicket.status === 'RESOLVED'
                ? 'bg-[#10b981]/20 text-[#10b981]'
                : 'bg-[#2563eb]/20 text-[#3b82f6]'
            }`}>
              {activeWorkspaceTicket.status === 'RESOLVED' ? 'RESOLVED' : 'IN PROGRESS'}
            </span>
            <span className="rounded-full bg-[#b45309]/20 px-2 py-0.5 text-[10px] font-black text-[#f59e0b]">
              ✦ {activeWorkspaceTicket.priority}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#10b981]/10 px-2 py-0.5 text-[10px] font-bold text-[#10b981]">
              <span className="size-1.5 rounded-full bg-[#10b981]" /> Connected
            </span>
            <span className="font-bold text-[var(--text-primary)] tracking-wide">{activeWorkspaceTicket.subject}</span>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 text-xs">
            <button
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shadow-sm"
              type="button"
              onClick={handleLeaveRoom}
            >
              ← Leave Room
            </button>
            <button
              className="flex items-center gap-1 rounded-xl border border-[#10b981]/40 bg-[#10b981]/10 px-3.5 py-1.5 font-bold text-[#10b981] hover:bg-[#10b981]/20 transition"
              type="button"
              onClick={handleResolve}
            >
              <CheckCircle2 size={13} />
              Resolve
            </button>
            <button
              className="flex items-center gap-1 rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/10 px-3.5 py-1.5 font-bold text-[#ef4444] hover:bg-[#ef4444]/20 transition"
              type="button"
              onClick={handleClose}
            >
              <XCircle size={13} />
              Close
            </button>
          </div>
        </div>

        {/* Main Workspace Area (Chat Canvas + Room Participants) */}
        <div className="flex flex-1 overflow-hidden">
          {/* Chat Canvas (Left) */}
          <div className="flex flex-1 flex-col justify-between bg-[var(--bg-base)] p-6 overflow-hidden transition-colors duration-200">
            {/* Messages Feed */}
            <div className="flex-1 space-y-4 overflow-y-auto pr-2">
              {activeWorkspaceTicket.messages.map((m) => {
                const isMod = m.sender === 'moderator'
                return (
                  <div
                    key={m.id}
                    className={[
                      'flex items-start gap-3 max-w-[70%]',
                      isMod ? 'ml-auto flex-row-reverse' : '',
                    ].join(' ')}
                  >
                    <div
                      className={[
                        'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm',
                        isMod ? 'bg-[#7c3aed] text-white' : 'bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-color)]',
                      ].join(' ')}
                    >
                      {m.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                        <span className="font-bold text-[var(--text-secondary)]">{m.name}</span>
                        <span>{m.timestamp}</span>
                      </div>
                      <div
                        className={[
                          'rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm',
                          isMod
                            ? 'bg-[#7c3aed] text-white rounded-tr-none'
                            : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-tl-none',
                        ].join(' ')}
                      >
                        {m.text}
                      </div>
                    </div>
                  </div>
                )
              })}
              {/* Live Typing Indicator */}
              {isUserTyping && (
                <div className="flex items-center gap-2 rounded-xl border border-[#3b82f6]/30 bg-[#3b82f6]/10 px-4 py-2 text-xs font-bold text-[#3b82f6] animate-pulse">
                  <span className="flex gap-1">
                    <span className="size-1.5 rounded-full bg-[#3b82f6] animate-bounce" />
                    <span className="size-1.5 rounded-full bg-[#3b82f6] animate-bounce [animation-delay:0.2s]" />
                    <span className="size-1.5 rounded-full bg-[#3b82f6] animate-bounce [animation-delay:0.4s]" />
                  </span>
                  <span>{activeWorkspaceTicket.userName} is typing...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="mt-4 flex gap-2">
              <input
                className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#7c3aed] focus:outline-none shadow-sm"
                placeholder="Type your message... (Enter to send, Shift+Enter for newline)"
                type="text"
                value={replyText}
                onChange={(e) => {
                  setReplyText(e.target.value)
                  if (activeWorkspaceTicket) {
                    sendTypingStatus(activeWorkspaceTicket.id, 'moderator', true)
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendReply()
                }}
              />
              <button
                className="flex items-center gap-2 rounded-xl bg-[#7c3aed] px-6 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-[#6d28d9] disabled:opacity-50"
                disabled={!replyText.trim()}
                type="button"
                onClick={handleSendReply}
              >
                <Send size={14} />
                Send
              </button>
            </div>
          </div>

          {/* Right Panel: Room Participants */}
          <div className="w-[260px] shrink-0 border-l border-[var(--border-color)] bg-[var(--bg-navbar)] p-4 space-y-4 transition-colors duration-200">
            <h3 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
              <UserCheck size={14} className="text-[#8b5cf6]" />
              Room Participants (3)
            </h3>

            <div className="space-y-2 text-xs">
              {/* Customer */}
              <div
                className={[
                  'rounded-xl border p-3 space-y-1 transition-all shadow-sm',
                  isCustomerOnline
                    ? 'border-[#10b981]/40 bg-[#10b981]/10'
                    : 'border-[var(--border-color)] bg-[var(--bg-card)]',
                ].join(' ')}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">{activeWorkspaceTicket.userName}</span>
                  <span
                    className={[
                      'size-2 rounded-full',
                      isCustomerOnline ? 'bg-[#10b981] animate-pulse' : 'bg-[var(--text-muted)]',
                    ].join(' ')}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className={isCustomerOnline ? 'text-[#10b981] font-bold' : 'text-[var(--text-muted)]'}>
                    [CUSTOMER]
                  </span>
                  <span className={isCustomerOnline ? 'text-[#10b981] font-bold' : 'text-[var(--text-muted)]'}>
                    {isCustomerOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
              </div>

              {/* Lead Moderator (Active) */}
              <div className="rounded-xl border border-[#7c3aed]/40 bg-[#7c3aed]/10 p-3 space-y-1 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">{moderatorName}</span>
                  <span className="size-2 rounded-full bg-[#10b981]" />
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#8b5cf6] font-bold">[LEAD MODERATOR]</span>
                  <span className="text-[#10b981] font-bold">Online</span>
                </div>
              </div>

              {/* Secondary Moderator */}
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3 space-y-1 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-secondary)]">moderator_b</span>
                  <span className="size-2 rounded-full bg-[var(--text-muted)]" />
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                  <span>[MODERATOR]</span>
                  <span>Offline</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ── 2. List View of Open Support Conversations (Image 3 Design) ────────── */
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

      {/* Ticket Cards List */}
      <div className="space-y-4">
        {conversations.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4 transition hover:border-[#2563eb] shadow-sm duration-200"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-bold text-[var(--text-muted)]">{t.id}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  t.status === 'RESOLVED'
                    ? 'bg-[#10b981]/20 text-[#10b981]'
                    : 'bg-[#2563eb]/20 text-[#3b82f6]'
                }`}>
                  {t.status === 'RESOLVED' ? 'RESOLVED' : 'IN PROGRESS'}
                </span>
                <span className="rounded-full bg-[#b45309]/20 px-2 py-0.5 text-[10px] font-black text-[#f59e0b]">
                  ✦ {t.priority}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  type="button"
                  onClick={() => setActiveWorkspaceTicket(t)}
                >
                  Details
                </button>

                <button
                  className="rounded-xl bg-[#7c3aed] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#6d28d9] shadow-md"
                  type="button"
                  onClick={() => setActiveWorkspaceTicket(t)}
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
              <span>👤 Customer: {t.userName}</span>
              <span>⊙ Lead Moderator: {t.assignedModerator || 'Assigned'}</span>
            </div>
          </div>
        ))}

        {conversations.length === 0 && (
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-xs text-[var(--text-secondary)] shadow-sm">
            No active open conversations in progress.
          </div>
        )}
      </div>
    </div>
  )
}
