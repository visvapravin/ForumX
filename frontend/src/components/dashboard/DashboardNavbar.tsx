import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, LogOut, MessageCircle, Plus, UserRound, MessageSquarePlus, CheckCheck } from 'lucide-react'
import logo from '../../assets/logo.jpeg'
import defaultAvatar from '../../assets/default-avatar.png'
import { routePaths } from '../../routes/routePaths'
import { useLogout } from '../../hooks/useLogout'
import { useAuthStore } from '../../store/authStore'
import { useTenantSlug } from '../../hooks/useTenantSlug'
import { SearchBar } from './SearchBar'
import { ThemeToggle } from '../common/ThemeToggle'
import { tokenStorage } from '../../utils/tokenStorage'
import { notificationService, type NotificationItem } from '../../services/notificationService'

const formatPostedAt = (createdAt: string) => {
  const diff = Date.now() - new Date(createdAt).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export const DashboardNavbar = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const tenantSlug = useTenantSlug()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const user = useAuthStore((state) => state.user)
  const rawUser = user || tokenStorage.getUser()
  const username = [rawUser?.firstName, rawUser?.lastName].filter(Boolean).join(' ') || rawUser?.displayName?.trim() || rawUser?.username || (rawUser?.email ? rawUser.email.split('@')[0] : 'User')
  const userEmail = rawUser?.email || (rawUser?.username ? `${rawUser.username}@forumx.com` : '')

  const dropdownItems = [
    { label: 'Profile', icon: UserRound, path: tenantSlug ? routePaths.tenant.profile(tenantSlug) : routePaths.profile },
  ]

  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  // ── Local notification state (avoid react-query re-fetch on every mark-read) ──
  const [notifications, setNotifications] = useState<NotificationItem[]>([])

  const loadNotifications = useCallback(async () => {
    if (!rawUser) return
    try {
      const items = await notificationService.fetchNotifications()
      setNotifications(items)
    } catch {
      // ignore
    }
  }, [rawUser])

  // Fetch on mount and every 30 seconds
  useEffect(() => {
    loadNotifications()
    const timer = setInterval(loadNotifications, 30_000)
    return () => clearInterval(timer)
  }, [loadNotifications])

  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false)
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [notifOpen])

  // Optimistic mark-all-read: update local state immediately, then call API
  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    notificationService.markAllAsRead()
  }

  // Optimistic mark-one-read: update local state immediately, then call API
  const markAsRead = (item: NotificationItem) => {
    if (item.read) return
    setNotifications((prev) =>
      prev.map((n) => (n.backendId === item.backendId ? { ...n, read: true } : n)),
    )
    notificationService.markAsRead(item.backendId)
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false)
      }
    }
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isMenuOpen])

  const handleLogout = async () => {
    await logout()
    navigate(tenantSlug ? routePaths.tenant.login(tenantSlug) : routePaths.login, { replace: true })
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-navbar)] transition-colors duration-200">
      <div className="flex h-[54px] items-center gap-3 px-4 sm:px-5 xl:px-[22px]">

        {/* ── Logo ─────────────────────────────────────────────────── */}
        <Link className="flex shrink-0 items-center gap-3 xl:w-[220px]" to={tenantSlug ? routePaths.tenant.dashboard(tenantSlug) : routePaths.dashboard}>
          <div className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] p-[4px] shadow-[0_4px_14px_rgba(37,99,235,0.4)]">
            <img alt="ForumX" className="size-full rounded-full object-cover" src={logo} />
          </div>
          <span
            className="hidden text-[22px] font-black leading-none tracking-tight text-[#25A7FF] sm:inline"
            style={{ fontFamily: "'Nunito', sans-serif" }}
          >
            ForumX
          </span>
        </Link>

        {/* ── Search Bar ───────────────────────────────────────────── */}
        <div className="flex flex-1 justify-center max-w-[650px] mx-auto">
          <SearchBar />
        </div>

        {/* ── Right Action Controls ────────────────────────────────── */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">

          {/* Create */}
          <button
            className="flex h-[34px] items-center gap-[6px] rounded-full border border-[var(--border-color)] bg-transparent px-3 text-[14px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            type="button"
            onClick={() => navigate(tenantSlug ? routePaths.tenant.ask(tenantSlug) : routePaths.askQuestion)}
          >
            <Plus aria-hidden size={18} strokeWidth={2.5} />
            <span className="hidden sm:inline">Create</span>
          </button>

          {/* Bell & Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              aria-label="Notifications"
              className="relative flex size-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell aria-hidden size={22} strokeWidth={1.8} />
              {unreadCount > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex size-4.5 items-center justify-center rounded-full bg-[#ef4444] text-[10px] font-black text-white shadow-sm animate-in zoom-in duration-150">
                  {unreadCount}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div className="absolute right-0 top-11 z-50 w-80 sm:w-96 overflow-hidden rounded-[24px] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className="text-[#2563eb]" />
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">Notifications</h3>
                  </div>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="flex items-center gap-1 text-[12px] font-semibold text-[#2563eb] hover:underline"
                    >
                      <CheckCheck size={14} /> Mark all read
                    </button>
                  ) : null}
                </div>

                {/* Notifications List */}
                <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                  {notifications.length > 0 ? (
                    notifications.map((n) => {
                      return (
                        <div
                          key={n.id}
                          onClick={() => {
                            markAsRead(n)
                            setNotifOpen(false)
                            if (n.referenceId) {
                              const rt = (n.referenceType || '').toUpperCase()
                              if (rt === 'QUESTION') navigate(`/questions/${n.referenceId}`)
                              else if (rt === 'ANSWER') navigate(`/questions/${n.referenceId}`)
                            }
                          }}
                          className={`flex items-start gap-3 p-4 transition cursor-pointer hover:bg-[var(--bg-hover)] ${
                            !n.read ? 'bg-[#2563eb]/5' : ''
                          }`}
                        >
                          <div className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                            n.type === 'COMMENT' ? 'bg-[#a855f7]/10 text-[#a855f7]' : 'bg-[#2563eb]/10 text-[#2563eb]'
                          }`}>
                            {n.type === 'COMMENT' ? <MessageCircle size={16} /> : <MessageSquarePlus size={16} />}
                          </div>

                          <div className="flex-1 space-y-1 min-w-0">
                            <p className="text-[13px] font-medium leading-snug text-[var(--text-primary)] line-clamp-2">
                              {n.title || n.message}
                            </p>
                            {n.message && n.title && (
                              <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">{n.message}</p>
                            )}

                            <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-muted)]">
                              <span>{formatPostedAt(n.createdAt)}</span>
                            </div>
                          </div>

                          {!n.read ? (
                            <span className="size-2 rounded-full bg-[#2563eb] shrink-0 mt-1.5" />
                          ) : null}
                        </div>
                      )
                    })
                  ) : (
                    <div className="p-8 text-center text-xs font-medium text-[var(--text-muted)]">
                      No notifications yet
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Avatar with online dot + dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              aria-expanded={isMenuOpen}
              aria-label="User menu"
              className="relative flex items-center"
              type="button"
              onClick={() => setIsMenuOpen((o) => !o)}
            >
              {/* Avatar — alien image filling the circle */}
              <div className="flex size-[38px] shrink-0 overflow-hidden rounded-full bg-[#dde8f0]">
                <img alt="User avatar" className="size-full object-cover" src={defaultAvatar} />
              </div>
              {/* Green online dot — bottom-left */}
              <span className="absolute -bottom-[2px] -left-[2px] size-[13px] rounded-full border-[2.5px] border-[var(--bg-navbar)] bg-[#22c55e]" />
            </button>

            {isMenuOpen ? (
              <div className="absolute right-0 mt-3 w-56 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] py-2 shadow-[0_24px_80px_rgba(0,0,0,0.2)]">
                {/* User info header */}
                <div className="border-b border-[var(--border-subtle)] px-4 py-3">
                  <p className="text-[13px] font-bold text-[var(--text-primary)]">{username}</p>
                  {userEmail ? <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">{userEmail}</p> : null}
                </div>

                {dropdownItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      className="flex items-center gap-3 px-4 py-2.5 text-[13px] font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                      key={item.label}
                      to={item.path}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Icon aria-hidden size={16} />
                      {item.label}
                    </Link>
                  )
                })}

                <div className="border-t border-[var(--border-subtle)] mt-1" />
                <button
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-semibold text-[#ef4444] transition hover:bg-[#fef2f2]"
                  type="button"
                  onClick={handleLogout}
                >
                  <LogOut aria-hidden size={16} />
                  Log Out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile search */}
      <div className="border-t border-[var(--border-subtle)] px-4 py-3 md:hidden">
        <SearchBar />
      </div>
    </header>
  )
}
