/**
 * ticketService.ts
 *
 * Frontend service for the ForumX Support Desk.
 * Integrates with:
 *  - POST   /api/v1/support/tickets                         — create ticket
 *  - GET    /api/v1/support/tickets?status=OPEN             — list tickets
 *  - GET    /api/v1/support/tickets/{id}                    — get single ticket
 *  - POST   /api/v1/support/tickets/{id}/claim              — moderator claim
 *  - PUT    /api/v1/support/tickets/{id}/status             — update status
 *  - GET    /api/v1/support/tickets/dashboard/summary       — dashboard counts
 *  - POST   /api/v1/chat/{ticketId}/messages                — send chat message
 *  - GET    /api/v1/chat/{ticketId}/messages                — get chat history
 *  - GET    /api/v1/chat/{ticketId}/session                 — get session info
 *  - POST   /api/v1/chat/{ticketId}/join                    — join chat room
 *  - GET    /api/presence/online                            — online users
 */

import { apiClient, extractData } from './apiClient'
import { tokenStorage } from '../utils/tokenStorage'

// ── Types ─────────────────────────────────────────────────────────────────────

export type TicketPriority = 'HIGH' | 'MEDIUM' | 'LOW'

/** Backend TicketStatus values: OPEN, IN_PROGRESS, RESOLVED, CLOSED, REOPENED */
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REOPENED'

export type ChatMessage = {
  id: string
  sessionId: number | null
  senderId: number | null
  senderUsername: string
  content: string
  createdAt: string
  deleted: boolean
}

export type ChatSession = {
  id: number
  ticketId: number
  customerId: number | null
  moderatorId: number | null
  status: string
  createdAt: string
}

export type SupportTicket = {
  id: string
  numericId: number
  createdBy: number | null
  userEmail: string
  userName: string
  subject: string
  description: string
  priority: TicketPriority
  status: TicketStatus
  assignedTo: number | null
  assignedModerator: string | null
  createdAt: string
  updatedAt: string
  /** Populated by getChatMessages() — not returned by the ticket API */
  messages: ChatMessage[]
  chatSession: ChatSession | null
}

export type SupportDashboardSummary = {
  waiting: number
  open: number
  closed: number
  resolvedToday: number
  onlineModerators: number
}

// ── Backend DTO Mappers ───────────────────────────────────────────────────────

/** Map a backend TicketResponse to a frontend SupportTicket */
export const mapBackendTicket = (raw: any, currentUser?: any): SupportTicket => {
  const idStr = String(raw.id)
  const numericId = Number(raw.id)
  const createdBy = raw.createdBy ? Number(raw.createdBy) : null

  // Determine ticket creator username: if current user is creator, use currentUser name; else default to Customer
  const isCreator = currentUser && createdBy != null && Number(currentUser.userId) === createdBy
  const userEmail = isCreator ? (currentUser?.email || '') : ''
  const userName = isCreator
    ? ([currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(' ') ||
       currentUser?.displayName ||
       currentUser?.username ||
       'Customer')
    : 'Customer'

  const rawStatus = (raw.status || '').toString().toUpperCase()
  let status: TicketStatus = 'OPEN'
  if (rawStatus === 'IN_PROGRESS') status = 'IN_PROGRESS'
  else if (rawStatus === 'RESOLVED') status = 'RESOLVED'
  else if (rawStatus === 'CLOSED') status = 'CLOSED'
  else if (rawStatus === 'REOPENED') status = 'REOPENED'
  else status = 'OPEN'

  return {
    id: idStr,
    numericId,
    createdBy,
    userEmail,
    userName,
    subject: raw.subject || 'Support Ticket',
    description: raw.description || '',
    priority: ((raw.priority || 'MEDIUM') as string).toUpperCase() as TicketPriority,
    status,
    assignedTo: raw.assignedTo ? Number(raw.assignedTo) : null,
    assignedModerator: raw.assignedTo ? `Moderator #${raw.assignedTo}` : null,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    messages: [],
    chatSession: null,
  }
}

/** Map a backend ChatMessageResponse to a frontend ChatMessage */
export const mapBackendChatMessage = (m: any): ChatMessage => {
  const senderId = m.senderId != null ? Number(m.senderId) : null
  return {
    id: String(m.id || Math.random()),
    sessionId: m.sessionId != null ? Number(m.sessionId) : null,
    senderId,
    senderUsername: m.senderUsername || m.senderName || 'User',
    content: m.content || m.message || '',
    createdAt: m.createdAt || new Date().toISOString(),
    deleted: m.deleted || false,
  }
}

// ── BroadcastChannel for cross-tab sync ─────────────────────────────────────

const ticketChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('forumx_support_tickets_channel') : null

export const notifyTicketsUpdated = (): void => {
  try {
    window.dispatchEvent(new Event('forumx_tickets_updated'))
    ticketChannel?.postMessage('forumx_tickets_updated')
  } catch { /* ignore */ }
}

export const subscribeTickets = (callback: () => void): (() => void) => {
  const handler = () => callback()
  window.addEventListener('forumx_tickets_updated', handler)
  window.addEventListener('storage', handler)
  window.addEventListener('focus', handler)
  if (ticketChannel) {
    ticketChannel.onmessage = handler
  }
  return () => {
    window.removeEventListener('forumx_tickets_updated', handler)
    window.removeEventListener('storage', handler)
    window.removeEventListener('focus', handler)
  }
}

// ── Ticket API calls ──────────────────────────────────────────────────────────

/**
 * Fetch the current user's tickets from the backend.
 * Regular users see only their own tickets; moderators see all.
 */
export const fetchMyTickets = async (status?: TicketStatus): Promise<SupportTicket[]> => {
  const user = tokenStorage.getUser()
  try {
    const params: Record<string, string> = {}
    if (status) params.status = status
    const res = await apiClient.get<any>('/v1/support/tickets', { params })
    const pageData = extractData<any>(res)
    const rawList: any[] = Array.isArray(pageData) ? pageData : pageData?.content || []
    return rawList.map((t) => mapBackendTicket(t, user))
  } catch {
    return []
  }
}

/**
 * Fetch tickets by status — used by moderator views.
 * Moderators see all tenant tickets with this status.
 */
export const fetchTicketsByStatus = async (status: TicketStatus): Promise<SupportTicket[]> => {
  const user = tokenStorage.getUser()
  try {
    const res = await apiClient.get<any>('/v1/support/tickets', { params: { status } })
    const pageData = extractData<any>(res)
    const rawList: any[] = Array.isArray(pageData) ? pageData : pageData?.content || []
    return rawList.map((t) => mapBackendTicket(t, user))
  } catch {
    return []
  }
}

/**
 * Fetch a single ticket from the backend.
 */
export const fetchTicket = async (ticketId: string): Promise<SupportTicket | null> => {
  const user = tokenStorage.getUser()
  try {
    const res = await apiClient.get<any>(`/v1/support/tickets/${ticketId}`)
    const raw = extractData<any>(res)
    if (raw?.id) return mapBackendTicket(raw, user)
  } catch { /* ignore */ }
  return null
}

/**
 * Get the support dashboard summary (moderator-only).
 */
export const fetchDashboardSummary = async (): Promise<SupportDashboardSummary | null> => {
  try {
    const res = await apiClient.get<any>('/v1/support/tickets/dashboard/summary')
    const data = extractData<any>(res)
    if (data) {
      return {
        waiting: data.waiting ?? 0,
        open: data.open ?? 0,
        closed: data.closed ?? 0,
        resolvedToday: data.resolvedToday ?? 0,
        onlineModerators: data.onlineModerators ?? 0,
      }
    }
  } catch { /* ignore */ }
  return null
}

// ── Chat API calls ────────────────────────────────────────────────────────────

/**
 * Fetch chat messages for a ticket from /api/v1/chat/{ticketId}/messages.
 * Returns messages in ascending createdAt order (oldest first).
 */
export const fetchChatMessages = async (
  ticketId: string,
): Promise<ChatMessage[]> => {
  try {
    const res = await apiClient.get<any>(`/v1/chat/${ticketId}/messages`, {
      params: { size: 100 },
    })
    const data = extractData<any>(res)
    // Response is ChatMessageHistoryResponse: { content, hasMore, nextBeforeMessageId }
    const rawMessages: any[] = data?.content ?? data?.messages ?? (Array.isArray(data) ? data : [])
    return rawMessages.map((m) => mapBackendChatMessage(m))
  } catch {
    return []
  }
}

/**
 * Get the chat session details for a ticket.
 */
export const fetchChatSession = async (ticketId: string): Promise<ChatSession | null> => {
  try {
    const res = await apiClient.get<any>(`/v1/chat/${ticketId}/session`)
    const data = extractData<any>(res)
    if (data?.id) {
      return {
        id: Number(data.id),
        ticketId: Number(data.ticketId),
        customerId: data.customerId ? Number(data.customerId) : null,
        moderatorId: data.moderatorId ? Number(data.moderatorId) : null,
        status: data.status || 'WAITING',
        createdAt: data.createdAt || new Date().toISOString(),
      }
    }
  } catch { /* ignore */ }
  return null
}

/**
 * Send a chat message via /api/v1/chat/{ticketId}/messages.
 * Returns the new ChatMessage.
 */
export const sendChatMessage = async (
  ticketId: string,
  content: string,
): Promise<ChatMessage | null> => {
  try {
    const res = await apiClient.post<any>(`/v1/chat/${ticketId}/messages`, { content })
    const data = extractData<any>(res)
    if (data?.id) return mapBackendChatMessage(data)
  } catch { /* ignore */ }
  return null
}

/**
 * Join the chat room for a ticket (moderator).
 * Registers the current user as a participant.
 */
export const joinChatRoom = async (ticketId: string): Promise<boolean> => {
  try {
    await apiClient.post(`/v1/chat/${ticketId}/join`)
    return true
  } catch {
    return false
  }
}

export const DEFAULT_WELCOME_MESSAGE =
  "Hello! I'm your assigned support moderator. I'll be assisting you with your request today. Please describe your issue in as much detail as possible, and I'll do my best to help."

// ── Ticket Management ─────────────────────────────────────────────────────────

export const ticketService = {
  /**
   * Create a new support ticket.
   * Backend accepts: { subject, description, priority }
   */
  async createTicket(data: {
    subject: string
    description: string
    priority: TicketPriority
  }): Promise<SupportTicket | null> {
    const user = tokenStorage.getUser()
    try {
      const res = await apiClient.post<any>('/v1/support/tickets', {
        subject: data.subject,
        description: data.description,
        priority: data.priority,
      })
      const raw = extractData<any>(res)
      if (raw?.id) {
        const ticket = mapBackendTicket(raw, user)
        notifyTicketsUpdated()
        return ticket
      }
    } catch { /* ignore */ }
    return null
  },

  /**
   * Moderator claims a ticket — assigns themselves as lead moderator.
   * POST /api/v1/support/tickets/{ticketId}/claim
   */
  async claimTicket(ticketId: string): Promise<SupportTicket | null> {
    const user = tokenStorage.getUser()
    try {
      const res = await apiClient.post<any>(`/v1/support/tickets/${ticketId}/claim`)
      const raw = extractData<any>(res)
      if (raw?.id) {
        const ticket = mapBackendTicket(raw, user)
        // Also join the chat room
        await joinChatRoom(ticketId)

        // Automatically send system-generated welcome message once upon claim
        try {
          const history = await fetchChatMessages(ticketId)
          const welcomeAlreadySent = history.some((m) =>
            m.content.includes("I'm your assigned support moderator"),
          )
          if (!welcomeAlreadySent) {
            await sendChatMessage(ticketId, DEFAULT_WELCOME_MESSAGE)
          }
        } catch { /* ignore */ }

        notifyTicketsUpdated()
        return ticket
      }
    } catch { /* ignore */ }
    return null
  },

  /**
   * Update ticket status.
   * PUT /api/v1/support/tickets/{ticketId}/status
   */
  async updateStatus(ticketId: string, status: TicketStatus): Promise<SupportTicket | null> {
    const user = tokenStorage.getUser()
    try {
      const res = await apiClient.put<any>(`/v1/support/tickets/${ticketId}/status`, { status })
      const raw = extractData<any>(res)
      if (raw?.id) {
        const ticket = mapBackendTicket(raw, user)
        notifyTicketsUpdated()
        return ticket
      }
    } catch { /* ignore */ }
    return null
  },

  async resolveTicket(ticketId: string): Promise<SupportTicket | null> {
    return this.updateStatus(ticketId, 'RESOLVED')
  },

  async closeTicket(ticketId: string): Promise<SupportTicket | null> {
    return this.updateStatus(ticketId, 'CLOSED')
  },
}

// ── Legacy compatibility exports ──────────────────────────────────────────────
// These stubs prevent compilation errors from any remaining legacy imports.
// They are no-ops — all real logic uses the new functions above.

export const sendTypingStatus = (_ticketId: string, _role: 'user' | 'moderator', _isTyping: boolean): void => {
  // Typing is now sent via wsService.sendTyping(sessionId, action)
}

export const subscribeTyping = (
  _ticketId: string,
  _watchRole: 'user' | 'moderator',
  _callback: (isTyping: boolean) => void,
): (() => void) => {
  // Typing is now subscribed via wsService.subscribeToTyping(tenantId, sessionId, cb)
  return () => {}
}

export const sendPresenceHeartbeat = (_userEmail: string): void => {
  // Presence is handled by the WebSocket connection itself
}

export const checkUserOnlineStatus = async (_targetEmail?: string): Promise<boolean> => {
  // Use /api/presence/online filtered by userId if needed
  return false
}

export const subscribePresence = (_callback: unknown): (() => void) => () => {}

/** @deprecated - use fetchMyTickets() instead */
export const pollAllTicketsFromBackend = fetchMyTickets

/** @deprecated - use fetchTicket() instead */
export const pollTicketFromBackend = fetchTicket

// Legacy TicketMessage type alias for backward compat
export type TicketMessage = ChatMessage
