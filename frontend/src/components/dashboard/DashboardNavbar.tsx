import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, Bookmark, ChevronDown, LogOut, MessageCircle, Plus, Settings, UserRound, CircleHelp, LifeBuoy, MessageSquarePlus, CheckCheck } from 'lucide-react'
import logo from '../../assets/logo.jpeg'
import defaultAvatar from '../../assets/default-avatar.png'
import { routePaths } from '../../routes/routePaths'
import { useLogout } from '../../hooks/useLogout'
import { useAuthStore } from '../../store/authStore'
import { dashboardService } from '../../services/dashboardService'
import { SearchBar } from './SearchBar'
import { UserAvatar } from './UserAvatar'
import { ThemeToggle } from '../common/ThemeToggle'
import { LiveChat } from '../chat/LiveChat'

import { tokenStorage } from '../../utils/tokenStorage'

const dropdownItems = [
  { label: 'Profile', icon: UserRound, path: routePaths.profile },
]

export const DashboardNavbar = () => {
  const navigate = useNavigate()
  const logout = useLogout()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const user = useAuthStore((state) => state.user)
  const rawUser = user || tokenStorage.getUser()
  const username = [rawUser?.firstName, rawUser?.lastName].filter(Boolean).join(' ') || rawUser?.displayName?.trim() || rawUser?.username || (rawUser?.email ? rawUser.email.split('@')[0] : 'User')
  const userEmail = rawUser?.email || (rawUser?.username ? `${rawUser.username}@forumx.com` : '')

  const [notifOpen, setNotifOpen] = useState(false)
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('forumx_read_notifications') || '[]')
    } catch {
      return []
    }
  })
  const notifRef = useRef<HTMLDivElement>(null)

  const { data: feedData } = useQuery({
    queryKey: ['questions', 'feed'],
    queryFn: dashboardService.getHomeFeed,
    staleTime: 0,
  })

  const recentQuestions = feedData?.questions?.slice(0, 7) || []
  const unreadCount = recentQuestions.filter((q) => !readNotifIds.includes(q.id)).length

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

  const markAllAsRead = () => {
    const allIds = recentQuestions.map((q) => q.id)
    setReadNotifIds(allIds)
    localStorage.setItem('forumx_read_notifications', JSON.stringify(allIds))
  }

  const markAsRead = (id: string) => {
    if (!readNotifIds.includes(id)) {
      const updated = [...readNotifIds, id]
      setReadNotifIds(updated)
      localStorage.setItem('forumx_read_notifications', JSON.stringify(updated))
    }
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
    navigate(routePaths.login, { replace: true })
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-navbar)] transition-colors duration-200">
      <div className="flex h-[54px] items-center gap-3 px-4 sm:px-5 xl:px-[22px]">

        {/* ── Logo ─────────────────────────────────────────────────── */}
        <Link className="flex shrink-0 items-center gap-3 xl:w-[220px]" to={routePaths.dashboard}>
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

          {/* Chat Icon Toggle */}
          <button
            aria-label="Toggle AI Assistant"
            className="flex size-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            type="button"
            onClick={() => setChatOpen(v => !v)}
          >
            <MessageCircle aria-hidden size={22} strokeWidth={1.8} />
          </button>

          {/* Create */}
          <button
            className="flex h-[34px] items-center gap-[6px] rounded-full border border-[var(--border-color)] bg-transparent px-3 text-[14px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            type="button"
            onClick={() => navigate(routePaths.askQuestion)}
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
                  {recentQuestions.length > 0 ? (
                    recentQuestions.map((q) => {
                      const isRead = readNotifIds.includes(q.id)
                      return (
                        <div
                          key={q.id}
                          onClick={() => {
                            markAsRead(q.id)
                            setNotifOpen(false)
                            navigate(`/questions/${q.id}`)
                          }}
                          className={`flex items-start gap-3 p-4 transition cursor-pointer hover:bg-[var(--bg-hover)] ${
                            !isRead ? 'bg-[#2563eb]/5' : ''
                          }`}
                        >
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#2563eb]/10 text-[#2563eb]">
                            <MessageSquarePlus size={16} />
                          </div>

                          <div className="flex-1 space-y-1 min-w-0">
                            <p className="text-[13px] font-medium leading-snug text-[var(--text-primary)] line-clamp-2">
                              <strong className="font-bold text-[#2563eb]">{q.author.name}</strong> posted: "{q.title}"
                            </p>

                            <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-muted)]">
                              {q.communityName ? (
                                <span className="font-bold text-[var(--text-secondary)]">⚡ {q.communityName}</span>
                              ) : null}
                              {q.communityName ? <span>•</span> : null}
                              <span>{q.postedAt}</span>
                            </div>
                          </div>

                          {!isRead ? (
                            <span className="size-2 rounded-full bg-[#2563eb] shrink-0 mt-1.5" />
                          ) : null}
                        </div>
                      )
                    })
                  ) : (
                    <div className="p-8 text-center text-xs font-medium text-[var(--text-muted)]">
                      No recent notifications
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

      {/* Live Chat panel */}
      {chatOpen ? <LiveChat onClose={() => setChatOpen(false)} /> : null}
    </header>
  )
}
