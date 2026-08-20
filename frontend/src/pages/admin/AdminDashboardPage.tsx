import { useState, useEffect } from 'react'
import { Users, Shield, MessageSquare, Check, HelpCircle, Ban, User, Building2, Zap } from 'lucide-react'
import { adminService, type AdminOverviewStats, type ActivityItem } from '../../services/adminService'
import { useAuthStore } from '../../store/authStore'
import { tokenStorage } from '../../utils/tokenStorage'

// ── Role helper ───────────────────────────────────────────────────────────────

function useIsPlatformAdmin(): boolean {
  const user = useAuthStore((s) => s.user) || tokenStorage.getUser()
  return (user?.roles ?? []).some((r: string) => r.toUpperCase().includes('PLATFORM_ADMIN'))
}

// ── Platform Admin Dashboard ──────────────────────────────────────────────────

const PlatformAdminDashboard = ({
  stats,
  activities,
  loading,
}: {
  stats: AdminOverviewStats | null
  activities: ActivityItem[]
  loading: boolean
}) => {
  const statCards = [
    {
      title: 'Total Workspaces',
      value: stats?.totalTenants ?? '-',
      subtitle: 'Tenant workspaces',
      subtitleColor: 'text-[#a855f7]',
      dotColor: 'bg-[#a855f7]',
      icon: Building2,
      iconColor: 'text-[#a855f7]',
      bgColor: 'bg-[#a855f7]/10',
    },
    {
      title: 'Registered Users',
      value: stats?.totalUsers ?? '-',
      subtitle: 'Platform-wide',
      subtitleColor: 'text-[#3b82f6]',
      dotColor: 'bg-[#3b82f6]',
      icon: Users,
      iconColor: 'text-[#3b82f6]',
      bgColor: 'bg-[#3b82f6]/10',
    },
  ]

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'TENANT':
        return <Building2 size={14} className="text-[#a855f7]" />
      case 'USER':
        return <User size={14} className="text-[#3b82f6]" />
      default:
        return <Zap size={14} className="text-amber-400" />
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Platform Overview
        </h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Platform-level statistics — workspace provisioning and registered users.
        </p>
      </div>

      {/* Platform Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
        {loading
          ? Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 animate-pulse"
              >
                <div className="flex items-center justify-between">
                  <div className="size-8 rounded-xl bg-[var(--bg-hover)]" />
                  <div className="size-2 rounded-full bg-[var(--bg-hover)]" />
                </div>
                <div className="h-8 w-12 rounded bg-[var(--bg-hover)]" />
                <div className="h-3 w-20 rounded bg-[var(--bg-hover)]" />
              </div>
            ))
          : statCards.map((card, idx) => {
              const Icon = card.icon
              return (
                <div
                  key={idx}
                  className="relative flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition hover:border-[var(--border-subtle)]"
                >
                  <div className="flex items-center justify-between">
                    <div className={`flex size-9 items-center justify-center rounded-xl ${card.bgColor}`}>
                      <Icon size={18} className={card.iconColor} />
                    </div>
                    <span className={`size-2 rounded-full ${card.dotColor}`} />
                  </div>
                  <div className="mt-4 space-y-1">
                    <p className="text-3xl font-black text-[var(--text-primary)]">{card.value}</p>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">{card.title}</p>
                    <p className={`text-[11px] font-bold ${card.subtitleColor}`}>{card.subtitle}</p>
                  </div>
                </div>
              )
            })}
      </div>

      {/* Recent Platform Activity */}
      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Recent Platform Activity</h2>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 divide-y divide-[var(--border-subtle)] shadow-sm">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-3.5 px-2 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-full bg-[var(--bg-hover)]" />
                  <div className="h-3 w-64 rounded bg-[var(--bg-hover)]" />
                </div>
                <div className="h-3 w-16 rounded bg-[var(--bg-hover)]" />
              </div>
            ))
          ) : activities.length > 0 ? (
            activities.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3.5 px-2 text-xs font-semibold transition hover:bg-[var(--bg-hover)] rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-hover)]">
                    {getActivityIcon(item.type)}
                  </div>
                  <span className="text-[var(--text-primary)] font-medium">{item.text}</span>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">{item.timestamp}</span>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No recent platform activity.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Tenant Admin Dashboard ────────────────────────────────────────────────────

const TenantAdminDashboard = ({
  stats,
  activities,
  loading,
}: {
  stats: AdminOverviewStats | null
  activities: ActivityItem[]
  loading: boolean
}) => {
  const statCards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers ?? 0,
      subtitle: 'Workspace members',
      subtitleColor: 'text-[#a855f7]',
      dotColor: 'bg-[#a855f7]',
      icon: Users,
      iconColor: 'text-[#a855f7]',
      bgColor: 'bg-[#a855f7]/10',
    },
    {
      title: 'Moderators',
      value: stats?.moderatorCount ?? 0,
      subtitle: `${stats?.onlineModerators ?? 0} online now`,
      subtitleColor: 'text-[#3b82f6]',
      dotColor: 'bg-[#3b82f6]',
      icon: Shield,
      iconColor: 'text-[#ef4444]',
      bgColor: 'bg-[#ef4444]/10',
    },
    {
      title: 'Open Tickets',
      value: stats?.openTickets ?? 0,
      subtitle: 'In progress',
      subtitleColor: 'text-[#f97316]',
      dotColor: 'bg-[#f97316]',
      icon: MessageSquare,
      iconColor: 'text-[#f97316]',
      bgColor: 'bg-[#f97316]/10',
    },
    {
      title: 'Resolved Today',
      value: stats?.resolvedToday ?? 0,
      subtitle: 'Support tickets',
      subtitleColor: 'text-[#22c55e]',
      dotColor: 'bg-[#22c55e]',
      icon: Check,
      iconColor: 'text-[#22c55e]',
      bgColor: 'bg-[#22c55e]/10',
    },
    {
      title: 'Questions Posted',
      value: stats?.totalQuestions ?? 0,
      subtitle: 'In this workspace',
      subtitleColor: 'text-[#ec4899]',
      dotColor: 'bg-[#ec4899]',
      icon: HelpCircle,
      iconColor: 'text-[#ec4899]',
      bgColor: 'bg-[#ec4899]/10',
    },
    {
      title: 'Banned Users',
      value: stats?.bannedUsers ?? 0,
      subtitle: 'Under review',
      subtitleColor: 'text-[#ef4444]',
      dotColor: 'bg-[#ef4444]',
      icon: Ban,
      iconColor: 'text-[#ef4444]',
      bgColor: 'bg-[#ef4444]/10',
    },
  ]

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'USER':
        return <User size={14} className="text-[#3b82f6]" />
      case 'TICKET_PROGRESS':
        return <MessageSquare size={14} className="text-[#f97316]" />
      case 'TICKET_RESOLVED':
        return <Check size={14} className="text-[#22c55e]" />
      case 'QUESTION':
        return <HelpCircle size={14} className="text-[#ec4899]" />
      case 'BAN':
        return <Ban size={14} className="text-[#ef4444]" />
      case 'MODERATOR':
        return <Shield size={14} className="text-[#a855f7]" />
      default:
        return <User size={14} className="text-[#3b82f6]" />
    }
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">Admin Overview</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">Workspace statistics and activity at a glance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 animate-pulse"
              >
                <div className="flex items-center justify-between">
                  <div className="size-8 rounded-xl bg-[var(--bg-hover)]" />
                  <div className="size-2 rounded-full bg-[var(--bg-hover)]" />
                </div>
                <div className="h-8 w-12 rounded bg-[var(--bg-hover)]" />
                <div className="h-3 w-20 rounded bg-[var(--bg-hover)]" />
              </div>
            ))
          : statCards.map((card, idx) => {
              const Icon = card.icon
              return (
                <div
                  key={idx}
                  className="relative flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition hover:border-[var(--border-subtle)]"
                >
                  <div className="flex items-center justify-between">
                    <div className={`flex size-9 items-center justify-center rounded-xl ${card.bgColor}`}>
                      <Icon size={18} className={card.iconColor} />
                    </div>
                    <span className={`size-2 rounded-full ${card.dotColor}`} />
                  </div>
                  <div className="mt-4 space-y-1">
                    <p className="text-3xl font-black text-[var(--text-primary)]">{card.value}</p>
                    <p className="text-xs font-semibold text-[var(--text-secondary)]">{card.title}</p>
                    <p className={`text-[11px] font-bold ${card.subtitleColor}`}>{card.subtitle}</p>
                  </div>
                </div>
              )
            })}
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Recent Activity</h2>
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 divide-y divide-[var(--border-subtle)] shadow-sm">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-3.5 px-2 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-full bg-[var(--bg-hover)]" />
                  <div className="h-3 w-64 rounded bg-[var(--bg-hover)]" />
                </div>
                <div className="h-3 w-16 rounded bg-[var(--bg-hover)]" />
              </div>
            ))
          ) : activities.length > 0 ? (
            activities.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3.5 px-2 text-xs font-semibold transition hover:bg-[var(--bg-hover)] rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-hover)]">
                    {getActivityIcon(item.type)}
                  </div>
                  <span className="text-[var(--text-primary)] font-medium">{item.text}</span>
                </div>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">{item.timestamp}</span>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">No recent activity.</div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Entry point ───────────────────────────────────────────────────────────────

export const AdminDashboardPage = () => {
  const isPlatformAdmin = useIsPlatformAdmin()
  const [stats, setStats] = useState<AdminOverviewStats | null>(null)
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      const [sData, aData] = await Promise.all([
        adminService.getOverviewStats(),
        adminService.getRecentActivity(),
      ])
      setStats(sData)
      setActivities(aData)
      setLoading(false)
    }
    loadData()
  }, [])

  return isPlatformAdmin ? (
    <PlatformAdminDashboard stats={stats} activities={activities} loading={loading} />
  ) : (
    <TenantAdminDashboard stats={stats} activities={activities} loading={loading} />
  )
}
