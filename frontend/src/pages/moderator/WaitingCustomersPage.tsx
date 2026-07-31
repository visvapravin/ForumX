import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Clock } from 'lucide-react'
import { ticketService, subscribeTickets, pollAllTicketsFromBackend, type SupportTicket } from '../../services/ticketService'
import { useAuthStore } from '../../store/authStore'
import { routePaths } from '../../routes/routePaths'

export const WaitingCustomersPage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const moderatorName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.displayName || user?.username || 'moderator_a'
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refreshList = async () => {
    const all = await pollAllTicketsFromBackend()
    const waiting = all.filter((t) => {
      const s = (t.status || '').toString().trim().toUpperCase()
      return s === 'WAITING' || (!t.assignedModerator && s !== 'IN_PROGRESS' && s !== 'CLOSED' && s !== 'RESOLVED')
    })
    setTickets(waiting)
  }

  useEffect(() => {
    refreshList()
    // Poll backend every 400ms for sub-second cross-browser waiting queue updates
    const timer = setInterval(refreshList, 400)
    const unsubscribe = subscribeTickets(refreshList)
    return () => {
      clearInterval(timer)
      unsubscribe()
    }
  }, [])

  const handleRefresh = () => {
    setIsRefreshing(true)
    refreshList()
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const handleClaim = async (id: string) => {
    await ticketService.claimTicket(id, moderatorName)
    navigate(`${routePaths.moderatorOpen}?ticketId=${id}`)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Waiting Customers Queue
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Unassigned customer tickets awaiting first moderator claim.
          </p>
        </div>

        <button
          className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] shadow-sm"
          type="button"
          onClick={handleRefresh}
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
          Refresh Queue
        </button>
      </div>

      {/* Main Container */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 min-h-[480px] flex items-center justify-center shadow-sm transition-colors duration-200">
        {tickets.length === 0 ? (
          /* Empty State */
          <div className="text-center space-y-4 max-w-md">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-primary)] shadow-inner">
              <Clock size={32} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
                Queue Clear! No Waiting Customers
              </h2>
              <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                There are currently no unassigned customer tickets waiting in the queue.
              </p>
            </div>
          </div>
        ) : (
          /* Ticket List when tickets exist */
          <div className="w-full space-y-4">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 transition hover:border-[#2563eb] shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[var(--text-muted)]">{t.id}</span>
                    <span className="rounded-full bg-[#b45309]/20 px-2.5 py-0.5 text-[10px] font-black text-[#f59e0b]">
                      WAITING
                    </span>
                    <span className="rounded-full bg-[#b45309]/20 px-2 py-0.5 text-[10px] font-black text-[#f59e0b]">
                      ✦ {t.priority}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{t.subject}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">👤 Customer: {t.userName} ({t.userEmail})</p>
                </div>

                <button
                  className="rounded-xl bg-[#7c3aed] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#6d28d9]"
                  type="button"
                  onClick={() => handleClaim(t.id)}
                >
                  Claim Ticket &amp; Open Workspace →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
