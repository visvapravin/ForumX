/**
 * websocketService.ts
 * Singleton STOMP/SockJS WebSocket client for the ForumX Support Desk.
 *
 * Responsibilities:
 *  - Connect/disconnect to the Spring Boot /ws endpoint with JWT auth
 *  - Subscribe to chat message topics per chat session
 *  - Subscribe to typing indicator topics per chat session
 *  - Publish typing START/STOP STOMP frames
 *  - Auto-reconnect with exponential back-off
 */

import { Client, type IMessage } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { tokenStorage } from '../utils/tokenStorage'
import { env } from '../config/env'

// ── Types ────────────────────────────────────────────────────────────────────

export type ChatMessageEvent = {
  type: 'CHAT_MESSAGE_SENT'
  payload: {
    messageId: number
    sessionId: number
    tenantId: number
    senderId: number
    senderUsername: string
    content: string
    messageType: string
    deliveryStatus: string
    createdAt: string
  }
}

export type TypingEvent = {
  type: 'TYPING_STARTED' | 'TYPING_STOPPED'
  payload: {
    sessionId: number
    userId: number
    username: string
    displayName: string
    action: 'START' | 'STOP'
  }
}

export type ParticipantEvent = {
  type: 'PARTICIPANT_JOINED' | 'PARTICIPANT_LEFT'
  payload: {
    sessionId: number
    userId: number
    username: string
    tenantId: number
  }
}

export type WsRealtimeEvent = ChatMessageEvent | TypingEvent | ParticipantEvent

type UnsubscribeFn = () => void

// ── WebSocket Service Class ───────────────────────────────────────────────────

class WebSocketService {
  private client: Client | null = null
  private connected = false
  private connecting = false
  private subscriptions: Map<string, { id: string; callbacks: Set<(data: WsRealtimeEvent) => void> }> = new Map()
  private onConnectedCallbacks: Set<() => void> = new Set()

  private buildWsUrl(): string {
    // Build WebSocket base URL from the API base URL
    const apiBase = env.apiBaseUrl || 'http://localhost:8080/api'
    // Strip /api suffix and append /ws
    const serverBase = apiBase.replace(/\/api\/?$/, '')
    return `${serverBase}/ws`
  }

  /** Connect (idempotent — safe to call multiple times) */
  connect(): void {
    if (this.connected || this.connecting) return
    this.connecting = true

    const wsUrl = this.buildWsUrl()

    const token = tokenStorage.getAccessToken()
    this.client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      beforeConnect: () => {
        const currentToken = tokenStorage.getAccessToken()
        if (this.client) {
          this.client.connectHeaders = currentToken ? { Authorization: `Bearer ${currentToken}` } : {}
        }
      },
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,

      onConnect: () => {
        this.connected = true
        this.connecting = false
        // Re-subscribe all existing topics after reconnect
        this.subscriptions.forEach((sub, destination) => {
          if (this.client?.connected) {
            const stompSub = this.client.subscribe(destination, (msg) =>
              this.handleIncomingMessage(destination, msg),
            )
            sub.id = stompSub.id
          }
        })
        this.onConnectedCallbacks.forEach((cb) => cb())
      },

      onDisconnect: () => {
        this.connected = false
        this.connecting = false
      },

      onStompError: (frame) => {
        console.error('[WS] STOMP error:', frame.headers['message'])
        this.connecting = false
      },
    })

    this.client.activate()
  }

  /** Disconnect and clean up */
  disconnect(): void {
    this.client?.deactivate()
    this.connected = false
    this.connecting = false
    this.subscriptions.clear()
  }

  /** Register a callback to fire once connected */
  onConnected(cb: () => void): UnsubscribeFn {
    if (this.connected) {
      cb()
      return () => {}
    }
    this.onConnectedCallbacks.add(cb)
    return () => this.onConnectedCallbacks.delete(cb)
  }

  /** Subscribe to a STOMP topic destination */
  private ensureSubscription(destination: string): void {
    if (this.subscriptions.has(destination)) return
    const entry = { id: '', callbacks: new Set<(data: WsRealtimeEvent) => void>() }
    this.subscriptions.set(destination, entry)

    if (this.connected && this.client?.connected) {
      const stompSub = this.client.subscribe(destination, (msg) =>
        this.handleIncomingMessage(destination, msg),
      )
      entry.id = stompSub.id
    }
  }

  private handleIncomingMessage(destination: string, msg: IMessage): void {
    try {
      const parsed = JSON.parse(msg.body) as WsRealtimeEvent
      const entry = this.subscriptions.get(destination)
      entry?.callbacks.forEach((cb) => cb(parsed))
    } catch {
      // ignore malformed frames
    }
  }

  /**
   * Subscribe to chat events for a session.
   * Topic: /topic/tenants/{tenantId}/chat/{sessionId}
   */
  subscribeToChatSession(
    tenantId: number,
    sessionId: number,
    cb: (event: WsRealtimeEvent) => void,
  ): UnsubscribeFn {
    const destination = `/topic/tenants/${tenantId}/chat/${sessionId}`
    this.ensureSubscription(destination)
    const entry = this.subscriptions.get(destination)!
    entry.callbacks.add(cb)
    return () => {
      entry.callbacks.delete(cb)
      if (entry.callbacks.size === 0) {
        this.unsubscribeDestination(destination, entry.id)
      }
    }
  }

  /**
   * Subscribe to typing events for a session.
   * Topic: /topic/tenants/{tenantId}/chat/{sessionId}/typing
   */
  subscribeToTyping(
    tenantId: number,
    sessionId: number,
    cb: (event: TypingEvent) => void,
  ): UnsubscribeFn {
    const destination = `/topic/tenants/${tenantId}/chat/${sessionId}/typing`
    this.ensureSubscription(destination)
    const entry = this.subscriptions.get(destination)!
    const wrapper = (event: WsRealtimeEvent) => {
      if (event.type === 'TYPING_STARTED' || event.type === 'TYPING_STOPPED') {
        cb(event as TypingEvent)
      }
    }
    entry.callbacks.add(wrapper)
    return () => {
      entry.callbacks.delete(wrapper)
      if (entry.callbacks.size === 0) {
        this.unsubscribeDestination(destination, entry.id)
      }
    }
  }

  /**
   * Send a typing START or STOP event via STOMP.
   * Destination: /app/chat/{sessionId}/typing
   */
  sendTyping(sessionId: number, action: 'START' | 'STOP'): void {
    if (!this.connected || !this.client?.connected) return
    try {
      this.client.publish({
        destination: `/app/chat/${sessionId}/typing`,
        body: JSON.stringify({ action }),
      })
    } catch {
      // ignore if not connected
    }
  }

  private unsubscribeDestination(destination: string, subId: string): void {
    if (this.client?.connected && subId) {
      try {
        this.client.unsubscribe(subId)
      } catch { /* ignore */ }
    }
    this.subscriptions.delete(destination)
  }

  isConnected(): boolean {
    return this.connected
  }
}

// ── Singleton export ──────────────────────────────────────────────────────────
export const wsService = new WebSocketService()
