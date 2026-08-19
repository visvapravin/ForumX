import { useState, useEffect, useCallback } from 'react'
import { adminService, type AdminTicketItem } from '../../services/adminService'

export const SupportTicketManagementPage = () => {
  const [tickets, setTickets] = useState<AdminTicketItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadTickets = useCallback(async () => {
    setLoading(true)
    const data = await adminService.getAllTickets()
    setTickets(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  const getStatusBadge = (status: AdminTicketItem['status']) => {
    switch (status) {
      case 'CLOSED':
        return <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-hover)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--text-secondary)] uppercase">CLOSED</span>
      case 'IN_PROGRESS':
        return <span className="rounded-md border border-[#3B82F6]/30 bg-[#1E40AF]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#60A5FA] uppercase">IN PROGRESS</span>
      case 'OPEN':
        return <span className="rounded-md border border-[#F59E0B]/30 bg-[#78350F]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FBBF24] uppercase">WAITING</span>
      case 'RESOLVED':
        return <span className="rounded-md border border-[#10B981]/30 bg-[#065F46]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#34D399] uppercase">RESOLVED</span>
    }
  }

  const getPriorityBadge = (priority: AdminTicketItem['priority']) => {
    switch (priority) {
      case 'HIGH':
        return <span className="rounded-md border border-[#B91C1C]/50 bg-[#7F1D1D]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F87171] uppercase">HIGH</span>
      case 'MEDIUM':
        return <span className="rounded-md border border-[#B45309]/50 bg-[#78350F]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F59E0B] uppercase">MEDIUM</span>
      case 'LOW':
        return <span className="rounded-md border border-[#047857]/50 bg-[#064E3B]/40 px-2.5 py-0.5 text-[10px] font-extrabold text-[#34D399] uppercase">LOW</span>
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">All Support Tickets</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">Full platform-wide view of all support tickets.</p>
      </div>

      {/* Tickets Table Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-hover)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-6 py-4">Ticket</th>
                <th className="px-6 py-4">Title</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Priority</th>
                <th className="px-6 py-4">Moderator</th>
                <th className="px-6 py-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-medium">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 w-12 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-48 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-20 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-16 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 rounded bg-[var(--bg-hover)]" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-32 rounded bg-[var(--bg-hover)]" /></td>
                  </tr>
                ))
              ) : tickets.length > 0 ? (
                tickets.map((t) => (
                  <tr key={t.id} className="transition hover:bg-[var(--bg-hover)]">
                    {/* Ticket ID */}
                    <td className="px-6 py-4 font-mono font-bold text-[#3B82F6]">#{t.id}</td>

                    {/* Title */}
                    <td className="px-6 py-4 font-bold text-[var(--text-primary)] max-w-xs truncate">{t.subject}</td>

                    {/* Customer */}
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{t.customerUsername}</td>

                    {/* Status */}
                    <td className="px-6 py-4">{getStatusBadge(t.status)}</td>

                    {/* Priority */}
                    <td className="px-6 py-4">{getPriorityBadge(t.priority)}</td>

                    {/* Moderator */}
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{t.moderatorUsername || 'Unassigned'}</td>

                    {/* Created */}
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{t.createdAt}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[var(--text-muted)]">
                    No support tickets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
