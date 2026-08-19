import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Clock } from 'lucide-react'
import {
  fetchTicketsByStatus,
  ticketService,
  type SupportTicket,
} from '../../services/ticketService'
import { routePaths } from '../../routes/routePaths'

export const WaitingCustomersPage = () => {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [claimingId, setClaimingId] = useState<string | null>(null)

  // Backend: OPEN status = new tickets waiting for a moderator
  const loadWaiting = useCallback(async () => {
    const list = await fetchTicketsByStatus('OPEN')
    setTickets(list)
  }, [])

  useEffect(() => {
    loadWaiting()
    // Poll every 3s — fast enough to show new tickets promptly
    const timer = setInterval(loadWaiting, 3000)
    return () => clearInterval(timer)
  }, [loadWaiting])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadWaiting()
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const handleClaim = async (ticket: SupportTicket) => {
    setClaimingId(ticket.id)
    try {
      const claimed = await ticketService.claimTicket(ticket.id)
      if (claimed) {
        // Remove from the waiting list immediately
        setTickets((prev) => prev.filter((t) => t.id !== ticket.id))
        // Navigate to the open conversations workspace
        navigate(`${routePaths.moderatorOpen}?ticketId=${ticket.id}`)
      } else {
        // Claim succeeded on backend (ticket is now IN_PROGRESS), navigate anyway
        setTickets((prev) => prev.filter((t) => t.id !== ticket.id))
        navigate(`${routePaths.moderatorOpen}?ticketId=${ticket.id}`)
      }
    } finally {
      setClaimingId(null)
    }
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
          /* Ticket List */
          <div className="w-full space-y-4">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 transition hover:border-[#2563eb] shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[var(--text-muted)]">#{t.id}</span>
                    <span className="rounded-full bg-[#b45309]/20 px-2.5 py-0.5 text-[10px] font-black text-[#f59e0b]">
                      WAITING
                    </span>
                    <span className="rounded-full bg-[#b45309]/20 px-2 py-0.5 text-[10px] font-black text-[#f59e0b]">
                      ✦ {t.priority}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{t.subject}</h3>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-1">{t.description}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Submitted {t.createdAt ? new Date(t.createdAt).toLocaleString() : ''}
                  </p>
                </div>

                <button
                  className="rounded-xl bg-[#7c3aed] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#6d28d9] disabled:opacity-60 whitespace-nowrap ml-4"
                  disabled={claimingId === t.id}
                  type="button"
                  onClick={() => handleClaim(t)}
                >
                  {claimingId === t.id ? 'Claiming...' : 'Claim Ticket & Open Workspace →'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
