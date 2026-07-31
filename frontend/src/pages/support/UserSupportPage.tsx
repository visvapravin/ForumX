import { useState, useEffect } from 'react'
import { LifeBuoy, Plus, Clock, CheckCircle, Send, Shield, X } from 'lucide-react'
import { ticketService, subscribeTickets, sendTypingStatus, subscribeTyping, sendPresenceHeartbeat, pollTicketFromBackend, pollAllTicketsFromBackend, type SupportTicket, type TicketPriority } from '../../services/ticketService'
import { useAuthStore } from '../../store/authStore'

export const UserSupportPage = () => {
  const user = useAuthStore((state) => state.user)
  const userEmail = user?.email || 'visvapravin@example.com'
  const userName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.displayName || user?.username || 'User'

  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [isModeratorTyping, setIsModeratorTyping] = useState(false)

  // Form State
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('General Issue')
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM')
  const [description, setDescription] = useState('')

  const refreshTickets = () => {
    const list = ticketService.getUserTickets(userEmail)
    setTickets(list)
    if (list.length > 0 && !selectedTicketId) {
      setSelectedTicketId(list[0].id)
    }
  }

  // Heartbeat to backend every 1s (cross-browser presence)
  useEffect(() => {
    sendPresenceHeartbeat(userEmail)
    const timer = setInterval(() => sendPresenceHeartbeat(userEmail), 1000)
    return () => clearInterval(timer)
  }, [userEmail])

  // Refresh ticket list from local store + BroadcastChannel
  useEffect(() => {
    refreshTickets()
    const unsubscribe = subscribeTickets(refreshTickets)
    return () => unsubscribe()
  }, [userEmail])

  // Poll backend for user's tickets every 400ms — works across browsers
  useEffect(() => {
    const pollUserTickets = async () => {
      const all = await pollAllTicketsFromBackend()
      const normalized = userEmail.trim().toLowerCase()
      const mine = all.filter((t) => t.userEmail.trim().toLowerCase() === normalized)
      if (mine.length > 0) {
        setTickets(mine)
        if (!selectedTicketId) setSelectedTicketId(mine[0].id)
      }
    }
    pollUserTickets()
    const timer = setInterval(pollUserTickets, 400)
    return () => clearInterval(timer)
  }, [userEmail])

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0]

  // Poll the selected ticket from backend every 400ms (cross-browser live messages)
  useEffect(() => {
    if (!selectedTicket?.id) return
    const poll = async () => {
      const fresh = await pollTicketFromBackend(selectedTicket.id)
      if (fresh) {
        setTickets((prev) => prev.map((t) => t.id === fresh.id ? fresh : t))
      }
    }
    poll()
    const timer = setInterval(poll, 400)
    return () => clearInterval(timer)
  }, [selectedTicket?.id])

  // Subscribe to moderator typing via backend polling
  useEffect(() => {
    const ticketId = selectedTicket?.id
    if (!ticketId) return
    const unsubscribe = subscribeTyping(ticketId, 'moderator', (isTyping) => {
      setIsModeratorTyping(isTyping)
    })
    return () => unsubscribe()
  }, [selectedTicket?.id])

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !description.trim()) return

    const created = await ticketService.createTicketAsync({
      userEmail,
      userName,
      subject: subject.trim(),
      category,
      description: description.trim(),
      priority,
    })

    setSubject('')
    setDescription('')
    setIsModalOpen(false)
    refreshTickets()
    setSelectedTicketId(created.id)
  }

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedTicket) return
    setReplyText('')
    await ticketService.addReply(selectedTicket.id, replyText.trim(), 'user', userName)
    refreshTickets()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <LifeBuoy size={20} />
            </div>
            <h1 className="text-2xl font-black text-[var(--text-primary)]">Help &amp; Support Desk</h1>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Facing an issue? Raise a ticket to communicate directly with our moderation team.
          </p>
        </div>

        <button
          className="flex items-center gap-2 self-start rounded-xl bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#1d4ed8]"
          type="button"
          onClick={() => setIsModalOpen(true)}
        >
          <Plus size={16} />
          Raise Support Ticket
        </button>
      </div>

      {/* ── Main 2-Column Console ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: My Tickets List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            My Support Tickets ({tickets.length})
          </h2>

          <div className="space-y-3">
            {tickets.map((t) => {
              const isSelected = t.id === selectedTicketId
              return (
                <div
                  key={t.id}
                  className={[
                    'cursor-pointer rounded-2xl border p-4 transition shadow-md',
                    isSelected
                      ? 'border-[#2563eb] bg-[var(--bg-hover)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--border-subtle)]',
                  ].join(' ')}
                  onClick={() => setSelectedTicketId(t.id)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-blue-400">{t.id}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{t.updatedAt}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[var(--text-primary)] line-clamp-1">
                    {t.subject}
                  </h3>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-300">
                      {t.category}
                    </span>

                    <span
                      className={[
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold',
                        t.status === 'WAITING'
                          ? 'bg-amber-500/20 text-amber-300'
                          : t.status === 'IN_PROGRESS'
                            ? 'bg-purple-500/20 text-purple-300'
                            : t.status === 'RESOLVED'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-slate-500/20 text-slate-400',
                      ].join(' ')}
                    >
                      {t.status === 'WAITING' && <Clock size={10} />}
                      {t.status === 'IN_PROGRESS' && <Shield size={10} />}
                      {(t.status === 'CLOSED' || t.status === 'RESOLVED') && <CheckCircle size={10} />}
                      {t.status}
                    </span>
                  </div>
                </div>
              )
            })}

            {tickets.length === 0 && (
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
                <LifeBuoy size={28} className="mx-auto mb-2 opacity-50" />
                <p className="font-bold text-[var(--text-primary)]">No support tickets raised yet</p>
                <p className="mt-1">Click &quot;Raise Support Ticket&quot; above if you need assistance!</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Ticket Conversation & Moderator Chat */}
        <div className="lg:col-span-7 flex flex-col rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-xl overflow-hidden min-h-[500px]">
          {selectedTicket ? (
            <>
              {/* Ticket Header */}
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-400">{selectedTicket.id}</span>
                  <span
                    className={[
                      'rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase',
                      selectedTicket.status === 'WAITING'
                        ? 'bg-amber-500/20 text-amber-300'
                        : selectedTicket.status === 'IN_PROGRESS'
                          ? 'bg-purple-500/20 text-purple-300'
                          : selectedTicket.status === 'RESOLVED'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-500/20 text-slate-400',
                    ].join(' ')}
                  >
                    {selectedTicket.status}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">{selectedTicket.subject}</h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Category: {selectedTicket.category} &bull; Created {selectedTicket.createdAt}
                </p>
              </div>

              {/* Chat Canvas */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[280px] max-h-[400px]">
                {selectedTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={[
                      'max-w-[80%] rounded-2xl p-3.5 text-xs leading-relaxed',
                      m.sender === 'user'
                        ? 'ml-auto bg-[#2563eb] text-white rounded-br-none'
                        : 'mr-auto bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-color)] rounded-bl-none',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-2 font-bold mb-1 opacity-90 text-[11px]">
                      <span>{m.name}</span>
                      <span className="text-[10px] font-normal opacity-75">{m.timestamp}</span>
                    </div>
                    <p>{m.text}</p>
                  </div>
                ))}

                {/* Live Typing Indicator */}
                {isModeratorTyping && (
                  <div className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-3.5 py-2 text-xs font-bold text-purple-300 animate-pulse">
                    <span className="flex gap-1">
                      <span className="size-1.5 rounded-full bg-purple-400 animate-bounce" />
                      <span className="size-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.2s]" />
                      <span className="size-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.4s]" />
                    </span>
                    <span>Support Moderator is typing...</span>
                  </div>
                )}
              </div>

              {/* Reply Box */}
              {selectedTicket.status !== 'CLOSED' && selectedTicket.status !== 'RESOLVED' ? (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 flex gap-2">
                  <input
                    className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-4 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[#2563eb] focus:outline-none"
                    placeholder={
                      selectedTicket.assignedModerator
                        ? 'Type your message to the moderator...'
                        : 'Waiting for moderator to accept ticket...'
                    }
                    type="text"
                    value={replyText}
                    onChange={(e) => {
                      setReplyText(e.target.value)
                      if (selectedTicket) {
                        sendTypingStatus(selectedTicket.id, 'user', true)
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendReply()
                    }}
                  />
                  <button
                    className="flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] transition disabled:opacity-50"
                    disabled={!replyText.trim()}
                    type="button"
                    onClick={handleSendReply}
                  >
                    <Send size={14} />
                    Reply
                  </button>
                </div>
              ) : (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-center text-xs font-semibold text-[var(--text-muted)]">
                  {selectedTicket.status === 'RESOLVED'
                    ? 'This ticket has been marked as resolved by the moderator.'
                    : 'This ticket is marked as resolved and closed.'}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-12 text-[var(--text-muted)] text-xs">
              Select a ticket from the left or raise a new ticket to communicate with moderators.
            </div>
          )}
        </div>
      </div>

      {/* ── Raise Ticket Modal ───────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <LifeBuoy size={20} className="text-[#2563eb]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">Raise New Support Ticket</h2>
              </div>
              <button
                className="flex size-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form className="space-y-4 text-xs" onSubmit={handleCreateTicket}>
              <div>
                <label className="block font-bold text-[var(--text-primary)] mb-1">Subject</label>
                <input
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:border-[#2563eb] focus:outline-none"
                  placeholder="Brief summary of the issue..."
                  required
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-primary)] mb-1">Category</label>
                  <select
                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:border-[#2563eb] focus:outline-none"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="General Issue">General Issue</option>
                    <option value="Authentication">Authentication &amp; Login</option>
                    <option value="Question / Post">Question / Post Filtering</option>
                    <option value="API & Webhooks">API &amp; Developer</option>
                    <option value="Account Settings">Account Settings</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[var(--text-primary)] mb-1">Priority</label>
                  <select
                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:border-[#2563eb] focus:outline-none"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--text-primary)] mb-1">Problem Description</label>
                <textarea
                  className="w-full h-28 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] p-3.5 text-xs text-[var(--text-primary)] focus:border-[#2563eb] focus:outline-none resize-none"
                  placeholder="Describe your problem in detail so moderators can assist..."
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  className="rounded-xl border border-[var(--border-color)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="rounded-xl bg-[#2563eb] px-5 py-2 text-xs font-bold text-white shadow-lg hover:bg-[#1d4ed8]"
                  type="submit"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
