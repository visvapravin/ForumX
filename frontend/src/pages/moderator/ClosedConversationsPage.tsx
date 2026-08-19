import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Check } from 'lucide-react'
import { fetchTicketsByStatus, subscribeTickets, type SupportTicket } from '../../services/ticketService'

export const ClosedConversationsPage = () => {
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [activeTab, setActiveTab] = useState<'RESOLVED' | 'CLOSED'>('CLOSED')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refreshList = useCallback(async () => {
    const [resolvedList, closedList] = await Promise.all([
      fetchTicketsByStatus('RESOLVED'),
      fetchTicketsByStatus('CLOSED'),
    ])
    setTickets([...resolvedList, ...closedList])
  }, [])

  useEffect(() => {
    refreshList()
    const timer = setInterval(refreshList, 4000)
    const unsubscribe = subscribeTickets(refreshList)
    return () => {
      clearInterval(timer)
      unsubscribe()
    }
  }, [refreshList])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refreshList()
    setTimeout(() => setIsRefreshing(false), 500)
  }

  const filteredTickets = tickets.filter((t) => {
    if (activeTab === 'CLOSED') return t.status === 'CLOSED'
    return t.status === 'RESOLVED'
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Closed &amp; Resolved Archive
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Historical archive of resolved and closed customer tickets.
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

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          className={[
            'rounded-xl px-4 py-2 text-xs font-bold transition shadow-md',
            activeTab === 'CLOSED'
              ? 'bg-[#7c3aed] text-white'
              : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
          ].join(' ')}
          type="button"
          onClick={() => setActiveTab('CLOSED')}
        >
          Closed Archive
        </button>

        <button
          className={[
            'rounded-xl px-4 py-2 text-xs font-bold transition shadow-md',
            activeTab === 'RESOLVED'
              ? 'bg-[#7c3aed] text-white'
              : 'border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
          ].join(' ')}
          type="button"
          onClick={() => setActiveTab('RESOLVED')}
        >
          Resolved Archive
        </button>
      </div>

      {/* Main Container */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 min-h-[480px] shadow-sm transition-colors duration-200">
        {filteredTickets.length === 0 ? (
          /* Empty State */
          <div className="flex h-[400px] flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-input)] text-[var(--text-primary)]">
              <Check size={32} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
                No {activeTab} Tickets Found
              </h2>
              <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                There are currently no tickets in the {activeTab.toLowerCase()} archive.
              </p>
            </div>
          </div>
        ) : (
          /* Ticket List when archive has closed tickets */
          <div className="w-full space-y-4">
            {filteredTickets.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[var(--text-muted)]">#{t.id}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                      t.status === 'CLOSED' ? 'bg-slate-500/20 text-slate-400' : 'bg-[#10b981]/20 text-[#10b981]'
                    }`}>
                      {t.status === 'CLOSED' ? 'CLOSED' : 'RESOLVED'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.subject}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t.assignedModerator ? `Assigned to ${t.assignedModerator}` : 'Unassigned'}
                  </p>
                </div>
                <span className="text-xs text-[var(--text-secondary)] font-semibold">
                  {t.updatedAt ? new Date(t.updatedAt).toLocaleDateString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
