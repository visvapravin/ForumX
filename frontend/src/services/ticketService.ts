import { apiClient } from './apiClient'

export type TicketPriority = 'HIGH' | 'MEDIUM' | 'LOW'
export type TicketStatus = 'WAITING' | 'IN_PROGRESS' | 'CLOSED'

export type TicketMessage = {
  id: string
  sender: 'user' | 'moderator'
  name: string
  text: string
  timestamp: string
}

export type SupportTicket = {
  id: string
  userEmail: string
  userName: string
  subject: string
  category: string
  description: string
  priority: TicketPriority
  status: TicketStatus
  assignedModerator: string | null
  createdAt: string
  updatedAt: string
  messages: TicketMessage[]
}

const STORAGE_KEY = 'forumx_support_tickets_v3'

const loadTickets = (): SupportTicket[] => {
  try {
    const keys = ['forumx_support_tickets_v3', 'forumx_support_tickets_v2', 'forumx_support_tickets_v1', 'forumx_support_tickets']
    for (const key of keys) {
      const raw = localStorage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (key !== STORAGE_KEY) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed))
          }
          return parsed
        }
      }
    }
  } catch {
    // fallback
  }
  return []
}

const ticketChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('forumx_support_tickets_channel') : null

const saveTickets = (tickets: SupportTicket[]): void => {
  try {
    const raw = JSON.stringify(tickets)
    localStorage.setItem(STORAGE_KEY, raw)
    localStorage.setItem('forumx_support_tickets_v2', raw)
    localStorage.setItem('forumx_support_tickets_v1', raw)
    window.dispatchEvent(new Event('forumx_tickets_updated'))
    ticketChannel?.postMessage('forumx_tickets_updated')
  } catch {
    // ignore
  }
}

const mergeMessages = (a: TicketMessage[] = [], b: TicketMessage[] = []): TicketMessage[] => {
  const map = new Map<string, TicketMessage>()
  a.forEach((m) => map.set(m.id || `${m.sender}-${m.text}`, m))
  b.forEach((m) => map.set(m.id || `${m.sender}-${m.text}`, m))
  return Array.from(map.values())
}

// Background sync from backend database
const syncFromBackend = async () => {
  try {
    const res = await apiClient.get<any>('/v1/support/tickets')
    const rawList = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : null)

    if (rawList && rawList.length > 0) {
      const local = loadTickets()
      const localMap = new Map<string, SupportTicket>()
      local.forEach((t) => localMap.set(t.id, t))

      const mergedMap = new Map<string, SupportTicket>()

      rawList.forEach((t: any) => {
        const localT = localMap.get(t.id)
        if (localT) {
          const mergedMessages = mergeMessages(localT.messages, t.messages)
          mergedMap.set(t.id, {
            ...t,
            status: localT.status === 'CLOSED' || t.status === 'CLOSED' ? 'CLOSED' : (t.status || localT.status),
            assignedModerator: t.assignedModerator || localT.assignedModerator,
            messages: mergedMessages,
          })
        } else {
          mergedMap.set(t.id, t)
        }
      })

      local.forEach((t) => {
        if (!mergedMap.has(t.id)) {
          mergedMap.set(t.id, t)
        }
      })

      saveTickets(Array.from(mergedMap.values()))
    }
  } catch {
    // backend fallback to localStorage
  }
}

// Initial trigger
syncFromBackend()

/**
 * Fetches a single ticket directly from the database.
 * This is the cross-browser real-time mechanism — localStorage/BroadcastChannel
 * are same-browser only. Direct API polling is needed for different browsers.
 */
export const pollTicketFromBackend = async (ticketId: string): Promise<SupportTicket | null> => {
  try {
    const res = await apiClient.get<any>(`/v1/support/tickets/${ticketId}`)
    const raw = res.data?.data || res.data
    if (raw && raw.id) {
      // Update this ticket in local storage
      const current = loadTickets()
      const updated = current.map((t) => t.id === raw.id ? raw : t)
      if (!updated.some((t) => t.id === raw.id)) updated.unshift(raw)
      saveTickets(updated)
      return raw as SupportTicket
    }
  } catch {
    // ignore
  }
  return null
}

/**
 * Fetches ALL tickets from the database and merges with local state.
 * Merging ensures tickets created locally but not yet confirmed by DB are preserved.
 */
export const pollAllTicketsFromBackend = async (): Promise<SupportTicket[]> => {
  try {
    const res = await apiClient.get<any>('/v1/support/tickets')
    const rawList = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : null)
    if (rawList && rawList.length >= 0) {
      // Merge: DB is source of truth for existing tickets, but preserve any local-only tickets
      const local = loadTickets()
      const localMap = new Map<string, SupportTicket>()
      local.forEach((t) => localMap.set(t.id, t))

      const dbMap = new Map<string, SupportTicket>()
      rawList.forEach((t: any) => {
        const loc = localMap.get(t.id)
        const isClosed = loc?.status === 'CLOSED' || t.status === 'CLOSED'
        const isResolved = loc?.status === 'RESOLVED' || t.status === 'RESOLVED'
        const finalStatus = isClosed ? 'CLOSED' : (isResolved ? 'RESOLVED' : (t.status || loc?.status))
        dbMap.set(t.id, { ...t, status: finalStatus })
      })

      // Add any local tickets not yet in DB (race condition: just created)
      local.forEach((t) => {
        if (!dbMap.has(t.id)) {
          dbMap.set(t.id, t)
        }
      })

      const merged = Array.from(dbMap.values())
      saveTickets(merged)
      return merged
    }
  } catch {
    // ignore network errors — fall back to local
  }
  return loadTickets()
}

const typingChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('forumx_typing_channel') : null

const presenceChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('forumx_presence_channel') : null

export type TypingEvent = {
  ticketId: string
  senderRole: 'user' | 'moderator'
  isTyping: boolean
}

/**
 * Sends typing status to the backend server.
 * Works across different browsers since it goes through the shared PostgreSQL-backed server.
 */
export const sendTypingStatus = (ticketId: string, senderRole: 'user' | 'moderator', isTyping: boolean) => {
  // Send to backend (cross-browser)
  apiClient.post(`/v1/support/tickets/${ticketId}/typing`, { senderRole, isTyping }).catch(() => {})
  // Also broadcast locally for same-browser instant updates
  try { typingChannel?.postMessage({ ticketId, senderRole, isTyping }) } catch { /**/ }
}

/**
 * Polls backend for typing status. Also listens to BroadcastChannel for same-browser instant updates.
 */
export const subscribeTyping = (
  ticketId: string,
  watchRole: 'user' | 'moderator',
  callback: (isTyping: boolean) => void
): (() => void) => {
  let lastValue = false

  // Poll backend every 300ms
  const pollInterval = setInterval(async () => {
    try {
      const res = await apiClient.get<any>(`/v1/support/tickets/${ticketId}/typing?role=${watchRole}`)
      const val = res.data?.data === true || res.data === true
      if (val !== lastValue) {
        lastValue = val
        callback(val)
      }
    } catch { /**/ }
  }, 300)

  // Also listen to BroadcastChannel for same-browser instant updates
  const bcHandler = (event: MessageEvent<TypingEvent>) => {
    if (event.data && event.data.ticketId === ticketId && event.data.senderRole === watchRole) {
      lastValue = event.data.isTyping
      callback(event.data.isTyping)
    }
  }
  typingChannel?.addEventListener('message', bcHandler)

  return () => {
    clearInterval(pollInterval)
    typingChannel?.removeEventListener('message', bcHandler)
  }
}

export type PresenceEvent = {
  userEmail: string
  isOnline: boolean
  timestamp: number
}

/**
 * Sends presence heartbeat to backend server (cross-browser) + localStorage (same-browser fallback).
 */
export const sendPresenceHeartbeat = (userEmail: string) => {
  try {
    const normalized = (userEmail || '').trim().toLowerCase()
    if (!normalized) return
    // Backend heartbeat (works across browsers)
    apiClient.post('/v1/support/tickets/presence', { userEmail: normalized }).catch(() => {})
    // Also store locally for same-browser fallback
    const data = { userEmail: normalized, isOnline: true, timestamp: Date.now() }
    localStorage.setItem('forumx_user_presence_active', JSON.stringify(data))
    presenceChannel?.postMessage(data)
  } catch { /**/ }
}

/**
 * Checks user online status via backend API (cross-browser).
 */
export const checkUserOnlineStatus = async (targetEmail?: string): Promise<boolean> => {
  if (!targetEmail) return false
  try {
    const normalized = (targetEmail || '').trim().toLowerCase()
    const res = await apiClient.get<any>(`/v1/support/tickets/presence?userEmail=${encodeURIComponent(normalized)}`)
    if (res.data?.data === true || res.data === true) return true
  } catch { /**/ }
  // Fallback: localStorage same-browser check
  try {
    const raw = localStorage.getItem('forumx_user_presence_active')
    if (raw) {
      const parsed = JSON.parse(raw)
      const diff = Date.now() - (parsed.timestamp || 0)
      if (diff < 4000) return true
    }
  } catch { /**/ }
  return false
}

export const subscribePresence = (_callback: (evt: PresenceEvent) => void): (() => void) => {
  // Legacy stub — presence is now via checkUserOnlineStatus polling
  return () => {}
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

export const ticketService = {
  getAll(): SupportTicket[] {
    return loadTickets()
  },

  getWaiting(): SupportTicket[] {
    const list = loadTickets()
    return list.filter((t) => {
      const s = (t.status || '').toString().trim().toUpperCase()
      return (s === 'WAITING' || (!t.assignedModerator && s !== 'IN_PROGRESS' && s !== 'CLOSED' && s !== 'RESOLVED'))
    })
  },

  getOpen(): SupportTicket[] {
    const list = loadTickets()
    return list.filter((t) => {
      const s = (t.status || '').toString().trim().toUpperCase()
      return s === 'IN_PROGRESS' || (Boolean(t.assignedModerator) && s !== 'CLOSED' && s !== 'RESOLVED')
    })
  },

  getClosed(): SupportTicket[] {
    const list = loadTickets()
    return list.filter((t) => {
      const s = (t.status || '').toString().trim().toUpperCase()
      return s === 'CLOSED' || s === 'RESOLVED'
    })
  },

  getUserTickets(userEmail: string): SupportTicket[] {
    const normalized = userEmail.trim().toLowerCase()
    return loadTickets().filter((t) => t.userEmail.trim().toLowerCase() === normalized)
  },

  async createTicketAsync(data: {
    userEmail: string
    userName: string
    subject: string
    category: string
    description: string
    priority: TicketPriority
  }): Promise<SupportTicket> {
    try {
      const res = await apiClient.post<any>('/v1/support/tickets', data)
      // Backend wraps response in ApiResponse: { success: true, data: ticket }
      const ticket = res.data?.data || res.data
      if (ticket && ticket.id) {
        const current = loadTickets()
        const updated = [ticket, ...current.filter((t) => t.id !== ticket.id)]
        saveTickets(updated)
        return ticket as SupportTicket
      }
    } catch {
      // fallback to local
    }

    return this.createTicket(data)
  },

  createTicket(data: {
    userEmail: string
    userName: string
    subject: string
    category: string
    description: string
    priority: TicketPriority
  }): SupportTicket {
    const tickets = loadTickets()
    const newId = `TICK-${100 + tickets.length + 1}`

    const newTicket: SupportTicket = {
      id: newId,
      userEmail: data.userEmail,
      userName: data.userName,
      subject: data.subject,
      category: data.category,
      description: data.description,
      priority: data.priority,
      status: 'WAITING',
      assignedModerator: null,
      createdAt: 'Just now',
      updatedAt: 'Just now',
      messages: [
        {
          id: `M-${Date.now()}`,
          sender: 'user',
          name: data.userName,
          text: data.description,
          timestamp: 'Just now',
        },
      ],
    }

    const updated = [newTicket, ...tickets]
    saveTickets(updated)

    // Send HTTP POST to Spring Boot PostgreSQL backend
    apiClient.post('/v1/support/tickets', data).then((res) => {
      const saved = res.data?.data || res.data
      if (saved && saved.id) {
        const current = loadTickets()
        const merged = current.map((t) => (t.id === newTicket.id ? saved : t))
        if (!merged.some((t) => t.id === saved.id)) {
          merged.unshift(saved)
        }
        saveTickets(merged)
      }
    }).catch(() => {})

    return newTicket
  },

  async claimTicket(ticketId: string, moderatorName: string): Promise<SupportTicket | null> {
    try {
      // Always use backend as source of truth for claiming
      const res = await apiClient.post<any>(`/v1/support/tickets/${ticketId}/claim`, { moderatorName })
      const claimed = res.data?.data || res.data
      if (claimed && claimed.id) {
        const current = loadTickets()
        const updated = current.map((t) => t.id === claimed.id ? claimed : t)
        if (!updated.some((t) => t.id === claimed.id)) updated.unshift(claimed)
        saveTickets(updated)
        return claimed as SupportTicket
      }
    } catch { /**/ }

    // Fallback: update locally
    const tickets = loadTickets()
    let claimed: SupportTicket | null = null
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        claimed = {
          ...t,
          status: 'IN_PROGRESS',
          assignedModerator: moderatorName,
          updatedAt: 'Just now',
          messages: [
            ...t.messages,
            {
              id: `M-${Date.now()}`,
              sender: 'moderator',
              name: moderatorName,
              text: `Hello ${t.userName}! I have claimed your ticket and am looking into your issue now.`,
              timestamp: 'Just now',
            },
          ],
        }
        return claimed
      }
      return t
    })
    saveTickets(updated)
    return claimed
  },

  async addReply(ticketId: string, text: string, senderRole: 'user' | 'moderator', senderName: string): Promise<SupportTicket | null> {
    const tickets = loadTickets()
    let updatedTicket: SupportTicket | null = null

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        const newMsg: TicketMessage = {
          id: `M-${Date.now()}`,
          sender: senderRole,
          name: senderName,
          text,
          timestamp: 'Just now',
        }
        updatedTicket = {
          ...t,
          updatedAt: 'Just now',
          messages: [...t.messages, newMsg],
        }
        return updatedTicket
      }
      return t
    })

    saveTickets(updated)
    // Await the backend save so the next poll doesn't overwrite an unsaved reply
    try {
      await apiClient.post(`/v1/support/tickets/${ticketId}/reply`, { text, senderRole, senderName })
    } catch { /**/ }
    return updatedTicket
  },
  async resolveTicket(ticketId: string): Promise<SupportTicket | null> {
    try {
      await apiClient.post(`/v1/support/tickets/${ticketId}/resolve`, {})
    } catch { /**/ }

    const tickets = loadTickets()
    let resolved: SupportTicket | null = null

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        resolved = {
          ...t,
          status: 'RESOLVED' as any,
          updatedAt: 'Just now',
        }
        return resolved
      }
      return t
    })

    saveTickets(updated)
    return resolved
  },

  async closeTicket(ticketId: string): Promise<SupportTicket | null> {
    try {
      await apiClient.post(`/v1/support/tickets/${ticketId}/close`, {})
    } catch { /**/ }

    const tickets = loadTickets()
    let closed: SupportTicket | null = null

    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        closed = {
          ...t,
          status: 'CLOSED',
          updatedAt: 'Just now',
        }
        return closed
      }
      return t
    })

    saveTickets(updated)
    return closed
  },

  async clearAllAsync(): Promise<void> {
    try {
      await apiClient.delete('/v1/support/tickets/clear-all')
    } catch { /**/ }
    const keys = ['forumx_support_tickets_v3', 'forumx_support_tickets_v2', 'forumx_support_tickets_v1', 'forumx_support_tickets']
    keys.forEach((k) => localStorage.removeItem(k))
    window.dispatchEvent(new Event('forumx_tickets_updated'))
  },
}

