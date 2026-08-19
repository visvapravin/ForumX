import { useState, useEffect, useRef, useCallback } from 'react'
import { Send, CheckCircle2, Circle, CheckCheck, Shield, User } from 'lucide-react'
import {
  fetchChatMessages,
  fetchChatSession,
  sendChatMessage,
  joinChatRoom,
  fetchTicket,
  notifyTicketsUpdated,
  type SupportTicket,
  type TicketStatus,
  type ChatMessage,
} from '../../services/ticketService'
import { wsService, type WsRealtimeEvent } from '../../services/websocketService'
import { tokenStorage } from '../../utils/tokenStorage'

type Props = {
  ticket: SupportTicket
  currentUserId: number | null
  currentUserName: string
  userRole: 'user' | 'moderator'
  onStatusChange?: (newStatus: any) => void
  onLeaveWorkspace?: () => void
}

export const SupportDeskChat = ({
  ticket,
  currentUserId,
  currentUserName,
  userRole,
  onLeaveWorkspace: _onLeaveWorkspace,
}: Props) => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [chatSessionId, setChatSessionId] = useState<number | null>(null)
  const [replyText, setReplyText] = useState('')
  const [isPartnerTyping, setIsPartnerTyping] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isPartnerOnline, setIsPartnerOnline] = useState(true)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatContainerRef = useRef<HTMLDivElement>(null)
  const emitTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const partnerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' })
  }, [])

  // ── Helper: Check if a message belongs to the currently logged in user ────
  const checkIsSelf = useCallback(
    (m: ChatMessage): boolean => {
      // 1. Compare numeric user ID if available on both sides
      if (currentUserId != null && m.senderId != null) {
        return Number(m.senderId) === Number(currentUserId)
      }
      // 2. Exact string match on username (case-insensitive)
      if (currentUserName && m.senderUsername) {
        const cleanCurrent = currentUserName.trim().toLowerCase()
        const cleanSender = m.senderUsername.trim().toLowerCase()
        return cleanCurrent === cleanSender
      }
      return false
    },
    [currentUserId, currentUserName],
  )

  // ── Format HH:mm Time ───────────────────────────────────────────────────
  const formatTime = (isoString?: string) => {
    if (!isoString) return ''
    try {
      const d = new Date(isoString)
      if (isNaN(d.getTime())) return ''
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    } catch {
      return ''
    }
  }

  // ── Format Date Divider Label ───────────────────────────────────────────
  const formatDateDivider = (isoString?: string) => {
    if (!isoString) return ''
    try {
      const d = new Date(isoString)
      if (isNaN(d.getTime())) return ''
      const today = new Date()
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      if (d.toDateString() === today.toDateString()) return 'Today'
      if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return ''
    }
  }

  // ── Track active ticket ID in ref to prevent async race conditions ─────
  const currentTicketIdRef = useRef(ticket?.id)

  // ── Reset internal chat state whenever ticket.id changes ─────────────────
  useEffect(() => {
    currentTicketIdRef.current = ticket?.id
    setMessages([])
    setChatSessionId(null)
    chatSessionIdRef.current = null
    setReplyText('')
    setIsPartnerTyping(false)
    if (partnerTypingTimerRef.current) clearTimeout(partnerTypingTimerRef.current)
    if (emitTypingTimerRef.current) clearTimeout(emitTypingTimerRef.current)
  }, [ticket?.id])

  // ── Stable refs for ticket fields (avoid recreating callbacks on every re-render) ──
  const ticketDescRef = useRef(ticket.description)
  const ticketUserNameRef = useRef(ticket.userName)
  const ticketCreatedAtRef = useRef(ticket.createdAt)
  const ticketCreatedByRef = useRef(ticket.createdBy)
  const currentUserIdRef = useRef(currentUserId)
  const currentUserNameRef = useRef(currentUserName)
  useEffect(() => { ticketDescRef.current = ticket.description }, [ticket.description])
  useEffect(() => { ticketUserNameRef.current = ticket.userName }, [ticket.userName])
  useEffect(() => { ticketCreatedAtRef.current = ticket.createdAt }, [ticket.createdAt])
  useEffect(() => { ticketCreatedByRef.current = ticket.createdBy }, [ticket.createdBy])
  useEffect(() => { currentUserIdRef.current = currentUserId }, [currentUserId])
  useEffect(() => { currentUserNameRef.current = currentUserName }, [currentUserName])

  // ── Fetch chat session ONCE on mount (sessionId is stable after first load) ──
  const chatSessionIdRef = useRef<number | null>(null)
  useEffect(() => {
    if (!ticket?.id) return
    const targetId = ticket.id
    fetchChatSession(targetId).then((session) => {
      if (session && currentTicketIdRef.current === targetId) {
        setChatSessionId(session.id)
        chatSessionIdRef.current = session.id
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket?.id])

  // ── Load Chat Messages (poll every 4s as WebSocket fallback) ────────────
  const loadChatHistory = useCallback(async () => {
    if (!ticket?.id) return
    const targetId = ticket.id

    // Fetch history from /api/v1/chat/{ticketId}/messages
    const history = await fetchChatMessages(targetId)

    // Guard against race condition: if selected ticket changed while fetching, ignore results
    if (currentTicketIdRef.current !== targetId) return

    // Build initial opening message from ticket description (if not already in history)
    const initialList: ChatMessage[] = []
    const desc = ticketDescRef.current
    if (desc && desc.trim()) {
      const descMsgId = `desc-${targetId}`
      const descAlreadyExists = history.some(
        (m) => m.id === descMsgId || m.content.trim() === desc.trim(),
      )
      if (!descAlreadyExists) {
        const creatorId = ticketCreatedByRef.current != null ? Number(ticketCreatedByRef.current) : null
        const myId = currentUserIdRef.current
        initialList.push({
          id: descMsgId,
          sessionId: chatSessionIdRef.current,
          senderId: creatorId,
          senderUsername:
            creatorId && myId && creatorId === Number(myId)
              ? (currentUserNameRef.current || 'Customer')
              : (ticketUserNameRef.current || 'Customer'),
          content: desc,
          createdAt: ticketCreatedAtRef.current || new Date().toISOString(),
          deleted: false,
        })
      }
    }

    // Combine and deduplicate — strictly scoped to current ticket session
    setMessages((prev) => {
      const map = new Map<string, ChatMessage>()
      // Keep existing prev messages ONLY if they belong to this ticket's session or initial desc
      prev.forEach((m) => {
        if (
          (chatSessionIdRef.current != null && m.sessionId === chatSessionIdRef.current) ||
          m.id === `desc-${targetId}`
        ) {
          map.set(String(m.id), m)
        }
      })
      initialList.forEach((m) => map.set(String(m.id), m))
      history.forEach((m) => map.set(String(m.id), m))

      const sorted = Array.from(map.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )

      if (prev.length !== sorted.length) {
        setTimeout(() => scrollToBottom(false), 100)
      }
      return sorted
    })
  // Only depend on ticket.id — all other fields read via refs
  }, [ticket?.id, scrollToBottom])

  // Fire-and-forget room join ONCE on mount for moderator
  useEffect(() => {
    if (userRole === 'moderator' && ticket?.id) {
      joinChatRoom(ticket.id)
    }
  }, [ticket?.id, userRole])

  // Initial load + poll every 4s (WebSocket handles realtime; polling is fallback only)
  useEffect(() => {
    loadChatHistory()
    const timer = setInterval(loadChatHistory, 4000)
    return () => clearInterval(timer)
  }, [loadChatHistory])

  // ── WebSocket Connectivity & Subscriptions ──────────────────────────────
  useEffect(() => {
    const token = tokenStorage.getAccessToken()
    if (!token) return
    wsService.connect()
  }, [])

  useEffect(() => {
    if (!chatSessionId) return
    const user = tokenStorage.getUser()
    const tenantId = user?.tenantId || 1

    // ── Self-filter: reads from refs to always see current identity ──────
    const isEventFromSelf = (p: any): boolean => {
      const myId = currentUserIdRef.current ?? user?.userId ?? user?.id ?? null
      const myUsername = (user?.username || '').trim().toLowerCase()

      if (myId != null && p.userId != null && Number(p.userId) === Number(myId)) return true
      if (myUsername && p.username && p.username.trim().toLowerCase() === myUsername) return true
      return false
    }

    // ── Handle incoming typing event ──────────────────────────────────────
    const handleTypingEvent = (event: WsRealtimeEvent) => {
      if (event.type !== 'TYPING_STARTED' && event.type !== 'TYPING_STOPPED') return
      const p = (event as any).payload || {}

      if (isEventFromSelf(p)) return   // Don't show our own typing indicator

      const isTyping = event.type === 'TYPING_STARTED'
      setIsPartnerTyping(isTyping)

      // Auto-clear after 3.5s if we don't receive a STOPPED event
      if (partnerTypingTimerRef.current) clearTimeout(partnerTypingTimerRef.current)
      if (isTyping) {
        partnerTypingTimerRef.current = setTimeout(() => setIsPartnerTyping(false), 3500)
      }
    }

    // Subscribe to chat messages (CHAT_MESSAGE_SENT, PARTICIPANT_JOINED/LEFT)
    // NOTE: typing events arrive on the /typing sub-topic, NOT this topic.
    const unsubChat = wsService.subscribeToChatSession(
      tenantId,
      chatSessionId,
      (event: WsRealtimeEvent) => {
        if (event.type === 'CHAT_MESSAGE_SENT') {
          const p = event.payload
          const newMsg: ChatMessage = {
            id: String(p.messageId),
            sessionId: p.sessionId,
            senderId: p.senderId != null ? Number(p.senderId) : null,
            senderUsername: p.senderUsername || 'User',
            content: p.content,
            createdAt: p.createdAt || new Date().toISOString(),
            deleted: false,
          }

          setMessages((prev) => {
            if (prev.some((m) => String(m.id) === String(newMsg.id))) return prev
            const updated = [...prev, newMsg].sort(
              (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
            )
            return updated
          })

          // Clear typing indicator when partner sends a message
          setIsPartnerTyping(false)
          if (partnerTypingTimerRef.current) clearTimeout(partnerTypingTimerRef.current)
          setTimeout(() => scrollToBottom(true), 50)
        }

        if (event.type === 'PARTICIPANT_JOINED') setIsPartnerOnline(true)
        if (event.type === 'PARTICIPANT_LEFT') setIsPartnerOnline(false)
      },
    )

    // Subscribe to typing indicator topic separately
    const unsubTyping = wsService.subscribeToTyping(tenantId, chatSessionId, handleTypingEvent)

    return () => {
      unsubChat()
      unsubTyping()
      // Clear stale typing state on unmount
      setIsPartnerTyping(false)
      if (partnerTypingTimerRef.current) clearTimeout(partnerTypingTimerRef.current)
    }
  }, [chatSessionId, scrollToBottom])

  // ── Send Message ────────────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!replyText.trim() || isSending || isClosed) return
    const content = replyText.trim()
    setReplyText('')
    setIsSending(true)

    // Clear local typing timer & publish STOP
    isEmittingTypingRef.current = false
    if (emitTypingTimerRef.current) clearTimeout(emitTypingTimerRef.current)
    if (chatSessionId) wsService.sendTyping(chatSessionId, 'STOP')

    const sent = await sendChatMessage(ticket.id, content)
    setIsSending(false)

    if (sent) {
      // Set current user info on optimistic message
      sent.senderId = currentUserId
      sent.senderUsername = currentUserName

      setMessages((prev) => {
        if (prev.some((m) => String(m.id) === String(sent.id))) return prev
        const updated = [...prev, sent].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        )
        return updated
      })
      setTimeout(() => scrollToBottom(true), 50)
    }
  }

  // Track whether we have an active STARTED frame so we don't spam the broker
  const isEmittingTypingRef = useRef(false)

  // ── Handle Typing Frame Emission ────────────────────────────────────────
  const handleInputChange = (val: string) => {
    setReplyText(val)
    if (!chatSessionId || isClosed) return

    if (!val.trim()) {
      // Input became empty — immediately send STOP
      if (isEmittingTypingRef.current) {
        isEmittingTypingRef.current = false
        wsService.sendTyping(chatSessionId, 'STOP')
      }
      if (emitTypingTimerRef.current) clearTimeout(emitTypingTimerRef.current)
      return
    }

    // Send START only once per typing burst (not on every keystroke)
    if (!isEmittingTypingRef.current) {
      isEmittingTypingRef.current = true
      wsService.sendTyping(chatSessionId, 'START')
    }

    // Reset the auto-stop timer on every keystroke
    if (emitTypingTimerRef.current) clearTimeout(emitTypingTimerRef.current)
    emitTypingTimerRef.current = setTimeout(() => {
      isEmittingTypingRef.current = false
      if (chatSessionId) wsService.sendTyping(chatSessionId, 'STOP')
    }, 2500)
  }

  const [liveStatus, setLiveStatus] = useState<TicketStatus>(ticket.status)

  useEffect(() => {
    setLiveStatus(ticket.status)
  }, [ticket.status])

  // Poll latest ticket status from backend every 1.5s
  useEffect(() => {
    if (!ticket?.id) return
    const checkLiveStatus = async () => {
      const fresh = await fetchTicket(ticket.id)
      if (fresh && fresh.status !== liveStatus) {
        setLiveStatus(fresh.status)
        notifyTicketsUpdated()
      }
    }
    const timer = setInterval(checkLiveStatus, 1500)
    return () => clearInterval(timer)
  }, [ticket?.id, liveStatus])

  const isClosed = liveStatus === 'RESOLVED' || liveStatus === 'CLOSED'

  // Label for partner typing
  const typingLabel =
    userRole === 'user' ? 'Support Moderator is typing...' : 'Customer is typing...'

  // Group messages by Date Divider
  const groupedMessages: { dateLabel: string; msgs: ChatMessage[] }[] = []
  let lastDateLabel = ''

  messages.forEach((m) => {
    const label = formatDateDivider(m.createdAt)
    if (label !== lastDateLabel) {
      lastDateLabel = label
      groupedMessages.push({ dateLabel: label, msgs: [m] })
    } else {
      groupedMessages[groupedMessages.length - 1].msgs.push(m)
    }
  })

  return (
    <div className="flex flex-col h-full bg-[var(--bg-base)] transition-colors duration-200 overflow-hidden">
      {/* ── Top Header ───────────────────────────────────────────────────── */}
      <div className="h-14 border-b border-[var(--border-color)] bg-[var(--bg-card)] px-4 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          {/* Avatar with Status Dot */}
          <div className="relative flex size-9 items-center justify-center rounded-full bg-gradient-to-tr from-[#2563eb] to-[#7c3aed] text-white font-bold text-xs shadow">
            {userRole === 'user' ? 'M' : (ticket.userName ? ticket.userName.charAt(0).toUpperCase() : 'C')}
            <span
              className={[
                'absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-[var(--bg-card)]',
                isPartnerOnline ? 'bg-[#10b981]' : 'bg-slate-400',
              ].join(' ')}
              title={isPartnerOnline ? 'Online' : 'Offline'}
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold text-[var(--text-primary)]">
                {userRole === 'user'
                  ? (ticket.assignedModerator || 'Support Moderator')
                  : (ticket.userName || 'Customer')}
              </h3>

              {/* Online / Offline Status Badge / Typing indicator in header */}
              <span className="flex items-center gap-1 text-[10px] font-bold">
                {isPartnerTyping ? (
                  <span className="text-[#3b82f6] flex items-center gap-1 font-bold animate-pulse">
                    typing...
                  </span>
                ) : isPartnerOnline ? (
                  <span className="text-[#10b981] flex items-center gap-1">
                    <Circle size={6} className="fill-[#10b981]" /> Online
                  </span>
                ) : (
                  <span className="text-[var(--text-muted)] flex items-center gap-1">
                    <Circle size={6} className="fill-slate-400" /> Offline
                  </span>
                )}
              </span>
            </div>

            <p className="text-[10px] text-[var(--text-muted)] line-clamp-1">
              Ticket #{ticket.id} &bull; {ticket.subject}
            </p>
          </div>
        </div>

        {/* Status Pill & Actions */}
        <div className="flex items-center gap-2 text-xs">
          <span
            className={[
              'rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide uppercase',
              liveStatus === 'OPEN'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : liveStatus === 'IN_PROGRESS'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : liveStatus === 'RESOLVED'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-slate-500/20 text-slate-400 border border-slate-500/30',
            ].join(' ')}
          >
            {liveStatus === 'OPEN' ? 'WAITING' : liveStatus === 'IN_PROGRESS' ? 'IN PROGRESS' : liveStatus}
          </span>
        </div>
      </div>

      {/* ── Chat Messages Body ───────────────────────────────────────────── */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--bg-base)] transition-colors duration-200"
      >
        {groupedMessages.map((group, gIdx) => (
          <div key={gIdx} className="space-y-3">
            {/* Centered Date Badge */}
            {group.dateLabel && (
              <div className="flex justify-center my-2">
                <span className="rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] px-3 py-0.5 text-[10px] font-extrabold text-[var(--text-muted)] shadow-xs uppercase tracking-wider">
                  {group.dateLabel}
                </span>
              </div>
            )}

            {/* Messages in Group */}
            {group.msgs.map((m) => {
              // Dynamic check: Does this message belong to the currently authenticated user?
              const isSelf = checkIsSelf(m)

              return (
                <div
                  key={m.id}
                  className={[
                    'flex items-end gap-2 max-w-[78%] transition-all duration-150',
                    isSelf ? 'ml-auto flex-row-reverse' : 'mr-auto flex-row',
                  ].join(' ')}
                >
                  {/* Participant Avatar Icon */}
                  <div
                    className={[
                      'size-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-black shadow-xs mb-0.5',
                      isSelf
                        ? 'bg-blue-600 text-white'
                        : 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-color)]',
                    ].join(' ')}
                  >
                    {isSelf ? 'You' : (m.senderUsername ? m.senderUsername.charAt(0).toUpperCase() : <User size={12} />)}
                  </div>

                  {/* Chat Bubble */}
                  <div
                    className={[
                      'relative rounded-2xl px-4 py-2.5 shadow-sm text-xs leading-relaxed break-words space-y-1',
                      isSelf
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-xs'
                        : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-bl-xs',
                    ].join(' ')}
                  >
                    {/* Header Label inside bubble for incoming messages */}
                    {!isSelf && (
                      <div className="text-[10px] font-black tracking-wide text-blue-400 mb-0.5">
                        {m.senderUsername || (userRole === 'user' ? 'Support Moderator' : 'Customer')}
                      </div>
                    )}

                    {/* Message Content */}
                    <p className="whitespace-pre-wrap font-normal">{m.content}</p>

                    {/* Timestamp & Delivery Indicator */}
                    <div
                      className={[
                        'flex items-center justify-end gap-1 text-[9px] font-semibold pt-0.5',
                        isSelf ? 'text-blue-100/80' : 'text-[var(--text-muted)]',
                      ].join(' ')}
                    >
                      <span>{formatTime(m.createdAt)}</span>
                      {isSelf && <CheckCheck size={11} className="text-blue-200" />}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}

        {/* Live Partner Typing Indicator Bubble */}
        {isPartnerTyping && (
          <div className="flex items-center gap-2 mr-auto max-w-[70%]">
            <div className="size-7 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] shrink-0 flex items-center justify-center text-[10px] font-black text-[var(--text-primary)]">
              💬
            </div>
            <div className="rounded-2xl rounded-bl-xs bg-[var(--bg-card)] border border-[var(--border-color)] px-4 py-2.5 shadow-sm flex items-center gap-2 text-xs font-semibold text-blue-400 animate-pulse">
              <span className="flex gap-1">
                <span className="size-1.5 rounded-full bg-blue-500 animate-bounce" />
                <span className="size-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:0.2s]" />
                <span className="size-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:0.4s]" />
              </span>
              <span>{typingLabel}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Input Bar ────────────────────────────────────────────────────── */}
      <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-card)] shrink-0">
        {!isClosed ? (
          <div className="flex items-center gap-2">
            <textarea
              className="flex-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#2563eb] focus:outline-none resize-none max-h-24 min-h-[42px] transition shadow-inner"
              placeholder={`Message ${userRole === 'user' ? 'Support Moderator' : 'Customer'}... (Enter to send, Shift+Enter for newline)`}
              rows={1}
              value={replyText}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage()
                }
              }}
            />

            <button
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
              disabled={!replyText.trim() || isSending}
              type="button"
              onClick={handleSendMessage}
            >
              <Send size={16} />
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] p-3 text-center text-xs font-bold text-[var(--text-muted)] flex items-center justify-center gap-2">
            {liveStatus === 'RESOLVED' ? (
              <>
                <CheckCircle2 size={16} className="text-[#10b981]" />
                <span>This support ticket has been resolved. Chat is read-only.</span>
              </>
            ) : (
              <>
                <Shield size={16} className="text-slate-400" />
                <span>This ticket is closed. Chat session ended.</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
