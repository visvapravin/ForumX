import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, MessageSquare, Check, ArrowUpRight, Users, RefreshCw, ArrowRight, AlertCircle } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'
import { fetchDashboardSummary, subscribeTickets } from '../../services/ticketService'
import { wsService } from '../../services/websocketService'
import { useAuthStore } from '../../store/authStore'

export const ModeratorDashboardPage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [metrics, setMetrics] = useState({
    waitingCount: 0,
    openCount: 0,
    closedCount: 0,
    resolvedTodayCount: 0,
    onlineModeratorsCount: 0,
  })

  const loadCounts = useCallback(async () => {
    try {
      setError(null)
      const summary = await fetchDashboardSummary()
      if (summary) {
        setMetrics({
          waitingCount: summary.waiting,
          openCount: summary.open,
          closedCount: summary.closed,
          resolvedTodayCount: summary.resolvedToday,
          onlineModeratorsCount: summary.onlineModerators ?? 0,
        })
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard metrics')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCounts()
    const timer = setInterval(loadCounts, 5000)
    const unsubscribeTickets = subscribeTickets(loadCounts)
    let unsubscribePresence: (() => void) | undefined
    if (user?.tenantId) {
      unsubscribePresence = wsService.subscribeToPresence(user.tenantId, () => {
        loadCounts()
      })
    }
    return () => {
      clearInterval(timer)
      unsubscribeTickets()
      unsubscribePresence?.()
    }
  }, [loadCounts, user?.tenantId])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadCounts()
    setTimeout(() => {
      setIsRefreshing(false)
    }, 500)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* ── Title Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Support Operations Dashboard
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Realtime overview of workspace tickets and moderator activity.
          </p>
        </div>

        <button
          className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] shadow-sm"
          type="button"
          onClick={handleRefresh}
        >
          <RefreshCw size={14} className={isRefreshing || isLoading ? 'animate-spin' : ''} />
          Refresh Metrics
        </button>
      </div>

      {/* ── Error Banner ──────────────────────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-400">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── 5 Metrics Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Waiting Customers */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors duration-200">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Waiting Customers</span>
            <Clock size={16} className="text-[var(--text-muted)]" />
          </div>
          <div className="mt-4 text-3xl font-bold text-[var(--text-primary)]">{metrics.waitingCount}</div>
        </div>

        {/* Open Conversations */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors duration-200">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Open Conversations</span>
            <MessageSquare size={16} className="text-[var(--text-muted)]" />
          </div>
          <div className="mt-4 text-3xl font-bold text-[var(--text-primary)]">{metrics.openCount}</div>
        </div>

        {/* Closed */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors duration-200">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Closed</span>
            <Check size={16} className="text-[var(--text-muted)]" />
          </div>
          <div className="mt-4 text-3xl font-bold text-[var(--text-primary)]">{metrics.closedCount}</div>
        </div>

        {/* Resolved Today */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors duration-200">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Resolved Today</span>
            <ArrowUpRight size={16} className="text-[var(--text-muted)]" />
          </div>
          <div className="mt-4 text-3xl font-bold text-[var(--text-primary)]">{metrics.resolvedTodayCount}</div>
        </div>

        {/* Online Moderators */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 shadow-sm transition-colors duration-200">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-semibold">Online Moderators</span>
            <Users size={16} className="text-[var(--text-muted)]" />
          </div>
          <div className="mt-4 text-3xl font-bold text-[var(--text-primary)]">{metrics.onlineModeratorsCount}</div>
        </div>
      </div>

      {/* ── Moderator Queue Columns Section ──────────────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-[var(--text-primary)] tracking-tight">
          Moderator Queue Columns
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Column 1: WAITING */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#b45309]/30 bg-[var(--bg-card)] p-6 space-y-6 shadow-sm transition-colors duration-200">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-black tracking-wide text-[var(--text-primary)]">WAITING</span>
                <span className="rounded-full bg-[#b45309]/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#f59e0b]">
                  WAITING
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Unassigned customer tickets awaiting first moderator claim or join.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>Waiting Tickets</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{metrics.waitingCount}</span>
              </div>

              <button
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                type="button"
                onClick={() => navigate(routePaths.moderatorWaiting)}
              >
                <span>View Waiting Queue</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Column 2: OPEN */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#2563eb]/40 bg-[var(--bg-card)] p-6 space-y-6 shadow-sm transition-colors duration-200">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-black tracking-wide text-[var(--text-primary)]">OPEN</span>
                <span className="rounded-full bg-[#2563eb]/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#3b82f6]">
                  IN PROGRESS
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Active support conversations currently being handled by moderators.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>Active Conversations</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{metrics.openCount}</span>
              </div>

              <button
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                type="button"
                onClick={() => navigate(routePaths.moderatorOpen)}
              >
                <span>View Open Conversations</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Column 3: CLOSED */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#334155]/40 bg-[var(--bg-card)] p-6 space-y-6 shadow-sm transition-colors duration-200">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-black tracking-wide text-[var(--text-primary)]">CLOSED</span>
                <span className="rounded-full bg-[#334155]/30 px-2.5 py-0.5 text-[10px] font-black uppercase text-[var(--text-secondary)]">
                  CLOSED
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Resolved and closed support conversations archived in read-only mode.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>Closed Total</span>
                <span className="text-lg font-bold text-[var(--text-primary)]">{metrics.closedCount}</span>
              </div>

              <button
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                type="button"
                onClick={() => navigate(routePaths.moderatorClosed)}
              >
                <span>View Closed Archive</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
