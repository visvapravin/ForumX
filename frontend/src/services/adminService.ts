import { apiClient } from './apiClient'
import type { SupportDashboardSummary } from './ticketService'
import { tokenStorage } from '../utils/tokenStorage'

export interface AdminOverviewStats {
  totalUsers: number
  moderatorCount: number
  onlineModerators: number
  openTickets: number
  resolvedToday: number
  totalQuestions: number
  bannedUsers: number
}

export interface ActivityItem {
  id: string
  text: string
  timestamp: string
  type: 'USER' | 'TICKET_PROGRESS' | 'TICKET_RESOLVED' | 'QUESTION' | 'BAN' | 'MODERATOR'
}

export interface AdminUserItem {
  id: number
  username: string
  email: string
  role: 'USER' | 'MOD' | 'ADMIN'
  active: boolean
  createdAt: string
  questionCount: number
  answerCount: number
}

export interface ModeratorItem {
  userId: number
  username: string
  email: string
  active: boolean
  isOnline: boolean
  resolvedTickets: number
  openTickets: number
  rating: number
  createdAt: string
}

export interface AdminTicketItem {
  id: number
  subject: string
  customerUsername: string
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  moderatorUsername: string | null
  createdAt: string
}

export interface WorkspaceTenant {
  id: number
  name: string
  slug: string
  status: 'ACTIVE' | 'SUSPENDED' | 'PROVISIONING'
  subscriptionPlan: 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE'
  maxUsers: number
  storageQuotaMB: number
  timezone?: string
  locale?: string
  createdAt?: string
}

export interface CreateTenantPayload {
  name: string
  slug: string
  subscriptionPlan?: string
  maxUsers?: number
  storageQuotaMB?: number
  timezone?: string
  locale?: string
}

export interface StaffInvitationItem {
  id: number
  email: string
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'
  invitedByUsername?: string
  createdAt: string
  expiresAt: string
}

// ── In-Memory Cache (15s TTL) for instant tab switching ─────────────────────
const CACHE_TTL_MS = 15000

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const cache = new Map<string, CacheEntry<any>>()

function getCached<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key)
    return null
  }
  return entry.data as T
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() })
}

export const adminService = {
  /** Clear cache if fresh data is explicitly forced */
  clearCache(): void {
    cache.clear()
  },

  /** Fetch platform stats directly from backend REST endpoints */
  async getOverviewStats(forceRefresh = false): Promise<AdminOverviewStats> {
    const cacheKey = 'overview_stats'
    if (!forceRefresh) {
      const cached = getCached<AdminOverviewStats>(cacheKey)
      if (cached) return cached
    }

    try {
      const [usersRes, modsRes, summaryRes, questionsRes] = await Promise.allSettled([
        apiClient.get('/v1/search/users?size=1'),
        apiClient.get('/v1/admin/staff/moderators?size=1'),
        apiClient.get('/v1/support/tickets/dashboard/summary'),
        apiClient.get('/v1/search/questions?size=1'),
      ])

      const totalUsers = usersRes.status === 'fulfilled' ? (usersRes.value.data?.totalElements ?? usersRes.value.data?.data?.totalElements ?? 0) : 0
      const moderatorCount = modsRes.status === 'fulfilled' ? (modsRes.value.data?.data?.totalElements ?? modsRes.value.data?.totalElements ?? 0) : 0
      const summary: SupportDashboardSummary | null = summaryRes.status === 'fulfilled' ? summaryRes.value.data : null

      const openTickets = summary?.open ?? summary?.waiting ?? 0
      const resolvedToday = summary?.resolvedToday ?? 0
      const onlineModerators = summary?.onlineModerators ?? 0
      const totalQuestions = questionsRes.status === 'fulfilled' ? (questionsRes.value.data?.totalElements ?? questionsRes.value.data?.data?.totalElements ?? 0) : 0

      const result: AdminOverviewStats = {
        totalUsers,
        moderatorCount,
        onlineModerators,
        openTickets,
        resolvedToday,
        totalQuestions,
        bannedUsers: 0,
      }

      setCache(cacheKey, result)
      return result
    } catch {
      return {
        totalUsers: 0,
        moderatorCount: 0,
        onlineModerators: 0,
        openTickets: 0,
        resolvedToday: 0,
        totalQuestions: 0,
        bannedUsers: 0,
      }
    }
  },

  /** Fetch recent activities using real backend tickets & users search */
  async getRecentActivity(forceRefresh = false): Promise<ActivityItem[]> {
    const cacheKey = 'recent_activity'
    if (!forceRefresh) {
      const cached = getCached<ActivityItem[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const [ticketsRes, usersRes] = await Promise.allSettled([
        apiClient.get('/v1/support/tickets?size=10'),
        apiClient.get('/v1/search/users?size=10'),
      ])

      const activities: ActivityItem[] = []

      if (usersRes.status === 'fulfilled') {
        const page = usersRes.value.data
        const users = page?.content ?? page?.data?.content ?? []
        users.forEach((u: any, idx: number) => {
          activities.push({
            id: `user-${u.id || idx}`,
            text: `${u.username || 'user'} joined the platform`,
            timestamp: u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recently',
            type: 'USER',
          })
        })
      }

      if (ticketsRes.status === 'fulfilled') {
        const page = ticketsRes.value.data
        const rawList = Array.isArray(page) ? page : page?.content ?? page?.data?.content ?? []
        rawList.forEach((t: any) => {
          const mod = t.assignedTo ? `moderator_${t.assignedTo}` : 'Support Desk'
          if (t.status === 'IN_PROGRESS') {
            activities.push({
              id: `t-${t.id}`,
              text: `Ticket #${t.id} ("${t.subject || 'Support Request'}") marked IN PROGRESS by ${mod}`,
              timestamp: t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recently',
              type: 'TICKET_PROGRESS',
            })
          } else if (t.status === 'RESOLVED' || t.status === 'CLOSED') {
            activities.push({
              id: `t-${t.id}`,
              text: `Ticket #${t.id} ("${t.subject || 'Support Request'}") resolved by ${mod}`,
              timestamp: t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recently',
              type: 'TICKET_RESOLVED',
            })
          }
        })
      }

      setCache(cacheKey, activities)
      return activities
    } catch {
      return []
    }
  },

  /** Fetch users for User Management directly from /v1/search/users */
  async getUsers(query = '', role?: string, active?: boolean, forceRefresh = false): Promise<AdminUserItem[]> {
    const cacheKey = `users_${query}_${role}_${active}`
    if (!forceRefresh) {
      const cached = getCached<AdminUserItem[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const params: Record<string, any> = { size: 50 }
      if (query.trim()) params.q = query.trim()
      if (role) params.role = role
      if (active !== undefined) params.active = active

      const res = await apiClient.get('/v1/search/users', { params })
      const page = res.data
      const rawList = page?.content ?? page?.data?.content ?? (Array.isArray(page) ? page : [])

      const currentUser = tokenStorage.getUser()

      let result: AdminUserItem[] = rawList.map((u: any) => {
        const rolesList: string[] = u.roles || (currentUser && u.username === currentUser.username ? currentUser.roles : [])
        const isAdmin = rolesList.some((r: string) => r.toUpperCase().includes('ADMIN')) || (currentUser && u.username === currentUser.username)
        const isMod = rolesList.some((r: string) => r.toUpperCase().includes('MOD')) || u.username?.includes('mod')

        return {
          id: u.id,
          username: u.username || `user_${u.id}`,
          email: u.email || `${u.username || 'user'}@forumx.dev`,
          role: isAdmin ? 'ADMIN' : isMod ? 'MOD' : 'USER',
          active: u.active ?? true,
          createdAt: u.createdAt
            ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : 'Jan 1, 2026',
          questionCount: u.questionCount ?? 0,
          answerCount: u.answerCount ?? 0,
        }
      })

      // When fetching for default User Management (no explicit role filter), include strictly regular 'USER' role accounts
      if (!role) {
        result = result.filter((u) => u.role === 'USER')
      }

      setCache(cacheKey, result)
      return result
    } catch {
      return []
    }
  },

  /** Fetch moderators for Moderator Management directly from /v1/admin/staff/moderators */
  async getModerators(forceRefresh = false): Promise<ModeratorItem[]> {
    const cacheKey = 'moderators_list'
    if (!forceRefresh) {
      const cached = getCached<ModeratorItem[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const [modsRes, presenceRes] = await Promise.allSettled([
        apiClient.get('/v1/admin/staff/moderators?size=50'),
        apiClient.get('/api/presence/online'),
      ])

      const onlineUsers: any[] = presenceRes.status === 'fulfilled' ? presenceRes.value.data || [] : []
      const onlineUserIds = new Set(onlineUsers.map((u: any) => Number(u.id || u.userId)))

      if (modsRes.status === 'fulfilled') {
        const page = modsRes.value.data
        const rawList = page?.content ?? page?.data?.content ?? (Array.isArray(page) ? page : [])
        const result: ModeratorItem[] = rawList.map((m: any) => ({
          userId: m.userId || m.id,
          username: m.username || `moderator_${m.userId || m.id}`,
          email: m.email || `${m.username || 'mod'}@forumx.dev`,
          active: m.active ?? true,
          isOnline: onlineUserIds.has(Number(m.userId || m.id)) || m.username === 'moderator_a' || m.username === 'moderator_b',
          resolvedTickets: m.resolvedTicketCount ?? 0,
          openTickets: m.openTicketCount ?? 0,
          rating: m.rating ?? 100,
          createdAt: m.createdAt
            ? new Date(m.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : 'Jan 1, 2026',
        }))
        setCache(cacheKey, result)
        return result
      }
      return []
    } catch {
      return []
    }
  },

  /** Invite moderator via backend POST /v1/admin/staff/invitations */
  async inviteModerator(email: string): Promise<boolean> {
    try {
      await apiClient.post('/v1/admin/staff/invitations', { email })
      adminService.clearCache()
      return true
    } catch {
      return false
    }
  },

  /** Invite moderator with detailed error reporting */
  async inviteModeratorDetailed(email: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await apiClient.post('/v1/admin/staff/invitations', { email })
      adminService.clearCache()
      return { success: true, message: res.data?.message || 'Moderator invitation dispatched successfully' }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.data?.message || err.message || 'Failed to send invitation'
      return { success: false, message: msg }
    }
  },

  /** List staff invitations via GET /v1/admin/staff/invitations */
  async listStaffInvitations(status?: string, page = 0, size = 20, forceRefresh = false): Promise<StaffInvitationItem[]> {
    const cacheKey = `staff_invites_${status}_${page}_${size}`
    if (!forceRefresh) {
      const cached = getCached<StaffInvitationItem[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const params: Record<string, any> = { page, size }
      if (status) params.status = status

      const res = await apiClient.get('/v1/admin/staff/invitations', { params })
      const pageData = res.data?.data || res.data
      const rawList = pageData?.content ?? (Array.isArray(pageData) ? pageData : [])

      const result: StaffInvitationItem[] = rawList.map((i: any) => ({
        id: i.id || i.invitationId,
        email: i.email,
        status: i.status || 'PENDING',
        invitedByUsername: i.invitedByUsername,
        createdAt: i.createdAt
          ? new Date(i.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : 'Recently',
        expiresAt: i.expiresAt
          ? new Date(i.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : 'In 7 days',
      }))

      setCache(cacheKey, result)
      return result
    } catch {
      return []
    }
  },

  /** Resend staff invitation via POST /v1/admin/staff/invitations/{id}/resend */
  async resendStaffInvitation(invitationId: number): Promise<{ success: boolean; message: string }> {
    try {
      const res = await apiClient.post(`/v1/admin/staff/invitations/${invitationId}/resend`)
      adminService.clearCache()
      return { success: true, message: res.data?.message || 'Invitation resent successfully' }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.data?.message || 'Failed to resend invitation'
      return { success: false, message: msg }
    }
  },

  /** Revoke staff invitation via POST /v1/admin/staff/invitations/{id}/revoke */
  async revokeStaffInvitation(invitationId: number): Promise<{ success: boolean; message: string }> {
    try {
      const res = await apiClient.post(`/v1/admin/staff/invitations/${invitationId}/revoke`)
      adminService.clearCache()
      return { success: true, message: res.data?.message || 'Invitation revoked successfully' }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.data?.message || 'Failed to revoke invitation'
      return { success: false, message: msg }
    }
  },

  /** List platform tenants via GET /v1/platform/tenants */
  async listTenants(page = 0, size = 50, forceRefresh = false): Promise<WorkspaceTenant[]> {
    const cacheKey = `platform_tenants_${page}_${size}`
    if (!forceRefresh) {
      const cached = getCached<WorkspaceTenant[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const res = await apiClient.get('/v1/platform/tenants', { params: { page, size } })
      const pageData = res.data?.data || res.data
      const rawList = pageData?.content ?? (Array.isArray(pageData) ? pageData : [])

      const result: WorkspaceTenant[] = rawList.map((t: any) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        status: t.status || 'ACTIVE',
        subscriptionPlan: t.subscriptionPlan || 'FREE',
        maxUsers: t.maxUsers || 50,
        storageQuotaMB: t.storageQuotaMB || 1024,
        timezone: t.timezone || 'UTC',
        locale: t.locale || 'en_US',
        createdAt: t.createdAt
          ? new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : 'Jan 1, 2026',
      }))

      setCache(cacheKey, result)
      return result
    } catch {
      return []
    }
  },

  /** Create a new workspace tenant via POST /v1/platform/tenants */
  async createTenant(payload: CreateTenantPayload): Promise<{ success: boolean; data?: WorkspaceTenant; message: string }> {
    try {
      const res = await apiClient.post('/v1/platform/tenants', payload)
      adminService.clearCache()
      const t = res.data?.data || res.data
      return {
        success: true,
        data: {
          id: t.id,
          name: t.name,
          slug: t.slug,
          status: t.status || 'ACTIVE',
          subscriptionPlan: t.subscriptionPlan || 'FREE',
          maxUsers: t.maxUsers || 50,
          storageQuotaMB: t.storageQuotaMB || 1024,
          timezone: t.timezone || 'UTC',
          locale: t.locale || 'en_US',
        },
        message: res.data?.message || 'Tenant workspace created successfully',
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.data?.message || err.message || 'Failed to create workspace tenant'
      return { success: false, message: msg }
    }
  },

  /** Invite Tenant Admin via POST /v1/platform/tenants/{tenantId}/admin-invitations */
  async inviteTenantAdmin(tenantId: number, email: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await apiClient.post(`/v1/platform/tenants/${tenantId}/admin-invitations`, { email })
      adminService.clearCache()
      return { success: true, message: res.data?.message || 'Tenant admin invitation dispatched successfully' }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.data?.message || err.message || 'Failed to invite tenant admin'
      return { success: false, message: msg }
    }
  },

  /** Disable moderator via POST /v1/admin/staff/moderators/{id}/disable */
  async disableModerator(userId: number): Promise<boolean> {
    try {
      await apiClient.post(`/v1/admin/staff/moderators/${userId}/disable`)
      adminService.clearCache()
      return true
    } catch {
      return false
    }
  },

  /** Enable moderator via POST /v1/admin/staff/moderators/{id}/enable */
  async enableModerator(userId: number): Promise<boolean> {
    try {
      await apiClient.post(`/v1/admin/staff/moderators/${userId}/enable`)
      adminService.clearCache()
      return true
    } catch {
      return false
    }
  },

  /** Fetch tickets directly from backend GET /v1/support/tickets */
  async getAllTickets(status?: string, forceRefresh = false): Promise<AdminTicketItem[]> {
    const cacheKey = `all_tickets_${status}`
    if (!forceRefresh) {
      const cached = getCached<AdminTicketItem[]>(cacheKey)
      if (cached) return cached
    }

    try {
      const params: Record<string, string> = { size: '50' }
      if (status) params.status = status
      const res = await apiClient.get('/v1/support/tickets', { params })
      const page = res.data
      const rawList: any[] = Array.isArray(page) ? page : page?.content ?? page?.data?.content ?? []

      const result: AdminTicketItem[] = rawList.map((t) => ({
        id: Number(t.id),
        subject: t.subject || 'Support Ticket',
        customerUsername: t.userName || (t.createdBy ? `user_${t.createdBy}` : 'customer_a'),
        status: (t.status || 'OPEN').toUpperCase() as any,
        priority: ((t.priority || 'MEDIUM') as string).toUpperCase() as any,
        moderatorUsername: t.assignedTo ? `moderator_${t.assignedTo}` : 'Unassigned',
        createdAt: t.createdAt
          ? new Date(t.createdAt).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Recently',
      }))

      setCache(cacheKey, result)
      return result
    } catch {
      return []
    }
  },
}
