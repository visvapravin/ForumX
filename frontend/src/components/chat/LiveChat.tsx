import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { Send, X, Minus, MessageCircle } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { UserAvatar } from '../dashboard/UserAvatar'
import { env } from '../../config/env'

type ChatMsg = {
  id: string
  senderName: string
  senderUsername: string
  content: string
  timestamp: string
  type: 'CHAT' | 'JOIN' | 'LEAVE'
}

type Props = {
  onClose: () => void
}

export const LiveChat = ({ onClose }: Props) => {
  const user = useAuthStore((s) => s.user)
  const accessToken = useAuthStore((s) => s.accessToken)
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [connected, setConnected] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const clientRef = useRef<Client | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => {
        // Derive WebSocket URL from configured API base (strips /api suffix if present)
        const serverBase = (env.apiBaseUrl || '/api').replace(/\/api\/?$/, '')
        return new SockJS(`${serverBase}/ws/chat`)
      },
      connectHeaders: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      reconnectDelay: 3000,
      onConnect: () => {
        setConnected(true)
        // Subscribe to public chat topic
        client.subscribe('/topic/public-chat', (frame) => {
          const msg: ChatMsg = JSON.parse(frame.body)
          setMessages((prev) => [...prev, msg])
        })
        // Announce join
        client.publish({
          destination: '/app/chat.join',
          body: JSON.stringify({ content: '' }),
        })
      },
      onDisconnect: () => setConnected(false),
      onStompError: () => setConnected(false),
    })

    client.activate()
    clientRef.current = client

    return () => {
      client.deactivate()
    }
  }, [accessToken])

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, minimized])

  const sendMessage = () => {
    if (!input.trim() || !clientRef.current?.connected) return
    clientRef.current.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({ content: input.trim() }),
    })
    setInput('')
  }

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch { return '' }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col rounded-[18px] border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      style={{ width: 340 }}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between rounded-t-[18px] bg-[#2563eb] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="text-white" size={18} />
          <span className="text-[14px] font-bold text-white">Live Chat</span>
          <span className={[
            'ml-1 flex size-2 rounded-full',
            connected ? 'bg-[#4ade80]' : 'bg-[#fbbf24]',
          ].join(' ')} title={connected ? 'Connected' : 'Connecting...'} />
        </div>
        <div className="flex items-center gap-1">
          <button
            className="flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/20 transition"
            type="button"
            onClick={() => setMinimized(v => !v)}
          >
            <Minus size={16} />
          </button>
          <button
            className="flex size-7 items-center justify-center rounded-full text-white/70 hover:bg-white/20 transition"
            type="button"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* ── Messages ─────────────────────────────────────────── */}
          <div className="flex h-[340px] flex-col gap-2 overflow-y-auto p-3">
            {messages.length === 0 ? (
              <p className="mt-auto text-center text-[12px] text-[var(--text-muted)]">
                {connected ? 'No messages yet. Say hello! 👋' : 'Connecting...'}
              </p>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderUsername === user?.username
                const isSystem = msg.type === 'JOIN' || msg.type === 'LEAVE'

                if (isSystem) return (
                  <div key={msg.id} className="text-center text-[11px] text-[var(--text-muted)] py-1">
                    {msg.content}
                  </div>
                )

                return (
                  <div key={msg.id} className={['flex items-end gap-2', isMe ? 'flex-row-reverse' : ''].join(' ')}>
                    {!isMe && <UserAvatar name={msg.senderName} size="sm" />}
                    <div className={['flex flex-col gap-0.5 max-w-[220px]', isMe ? 'items-end' : 'items-start'].join(' ')}>
                      {!isMe && (
                        <span className="text-[11px] font-semibold text-[#2563eb] px-1">{msg.senderName}</span>
                      )}
                      <div className={[
                        'rounded-[14px] px-3 py-2 text-[13px] leading-[1.5]',
                        isMe
                          ? 'rounded-br-[4px] bg-[#2563eb] text-white'
                          : 'rounded-bl-[4px] bg-[var(--bg-hover)] text-[var(--text-primary)]',
                      ].join(' ')}>
                        {msg.content}
                      </div>
                      <span className="px-1 text-[10px] text-[var(--text-muted)]">{formatTime(msg.timestamp)}</span>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* ── Input ────────────────────────────────────────────── */}
          <div className="flex items-center gap-2 border-t border-[var(--border-color)] px-3 py-2.5">
            <input
              className="flex-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[#2563eb]"
              disabled={!connected}
              placeholder={connected ? 'Type a message...' : 'Connecting...'}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') sendMessage() }}
            />
            <button
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white transition hover:bg-[#1d4ed8] disabled:opacity-40"
              disabled={!input.trim() || !connected}
              type="button"
              onClick={sendMessage}
            >
              <Send size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
