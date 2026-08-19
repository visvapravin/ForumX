import { apiClient } from './apiClient'

// ── Backend Types ──────────────────────────────────────────────────────────
export type BackendNotificationType =
  | 'NEW_ANSWER'
  | 'NEW_COMMENT'
  | 'NEW_REPLY'
  | 'NEW_MENTION'
  | 'QUESTION_UPVOTED'
  | 'ANSWER_UPVOTED'
  | 'COMMENT_UPVOTED'
  | 'ANSWER_CREATED'
  | 'QUESTION_COMMENTED'
  | 'TICKET_CREATED'
  | 'TICKET_MESSAGE'
  | string

export interface BackendNotification {
  id: number
  recipientId: number
  actorId: number | null
  notificationType: BackendNotificationType
  title: string
  message: string
  referenceType: string | null
  referenceId: number | null
  read: boolean
  readAt: string | null
  createdAt: string
}

// ── Public UI Type ─────────────────────────────────────────────────────────
export interface NotificationItem {
  id: string
  backendId: number
  type: 'COMMENT' | 'ANSWER' | 'VOTE' | 'SYSTEM' | string
  title: string
  message: string
  referenceId: number | null
  referenceType: string | null
  createdAt: string
  read: boolean
}

// ── Map backend -> UI item ─────────────────────────────────────────────────
function mapBackendNotification(n: BackendNotification): NotificationItem {
  let type: NotificationItem['type'] = 'SYSTEM'
  const nt = (n.notificationType || '').toUpperCase()
  if (nt.includes('COMMENT') || nt === 'QUESTION_COMMENTED') type = 'COMMENT'
  else if (nt.includes('ANSWER') || nt === 'ANSWER_CREATED') type = 'ANSWER'
  else if (nt.includes('VOTE') || nt.includes('UPVOTE')) type = 'VOTE'
  else type = nt || 'SYSTEM'

  return {
    id: String(n.id),
    backendId: n.id,
    type,
    title: n.title || '',
    message: n.message || '',
    referenceId: n.referenceId ?? null,
    referenceType: n.referenceType ?? null,
    createdAt: n.createdAt,
    read: n.read,
  }
}

// ── Notification Service ───────────────────────────────────────────────────
export const notificationService = {
  /**
   * Fetch notifications from backend (server-side read state, no localStorage).
   * GET /api/notifications?size=50&sort=createdAt,desc
   */
  async fetchNotifications(size = 50): Promise<NotificationItem[]> {
    try {
      const res = await apiClient.get('/notifications', {
        params: { size, sort: 'createdAt,desc' },
      })
      // Backend returns Spring Page<NotificationResponse>
      const page = res.data
      const content: BackendNotification[] = page?.content ?? (Array.isArray(page) ? page : [])
      // Exclude chat messages & support ticket notifications
      const filtered = content.filter((n) => {
        const nt = (n.notificationType || '').toUpperCase()
        const refType = (n.referenceType || '').toUpperCase()
        const title = (n.title || '').toLowerCase()
        return (
          nt !== 'TICKET_MESSAGE' &&
          nt !== 'TICKET_CREATED' &&
          !nt.includes('TICKET') &&
          refType !== 'TICKET' &&
          !title.includes('chat message')
        )
      })
      return filtered.map(mapBackendNotification)
    } catch {
      return []
    }
  },

  /**
   * Get unread count directly from backend.
   * GET /api/notifications/unread/count
   */
  async fetchUnreadCount(): Promise<number> {
    try {
      const res = await apiClient.get('/notifications/unread/count')
      return res.data?.count ?? res.data?.unreadCount ?? 0
    } catch {
      return 0
    }
  },

  /**
   * Mark a single notification as read on the backend.
   * PATCH /api/notifications/{id}/read
   */
  async markAsRead(backendId: number): Promise<void> {
    try {
      await apiClient.patch(`/notifications/${backendId}/read`)
    } catch {
      // Silently ignore — optimistic update already applied in UI
    }
  },

  /**
   * Mark ALL notifications as read on the backend.
   * PATCH /api/notifications/read-all
   */
  async markAllAsRead(): Promise<void> {
    try {
      await apiClient.patch('/notifications/read-all')
    } catch {
      // Silently ignore — optimistic update already applied in UI
    }
  },
}
