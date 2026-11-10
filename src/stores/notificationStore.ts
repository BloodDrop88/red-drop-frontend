import { create } from 'zustand'
import * as notificationsApi from '../api/notifications'
import type { ApiNotification } from '../api/notifications'

interface NotificationState {
  items: ApiNotification[]
  unreadCount: number
  loaded: boolean
  fetch: () => Promise<void>
  markAllRead: () => Promise<void>
  reset: () => void
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  items: [],
  unreadCount: 0,
  loaded: false,

  fetch: async () => {
    const inbox = await notificationsApi.listNotifications()
    set({ items: inbox.items, unreadCount: inbox.unreadCount, loaded: true })
  },

  // The list stays as it was on screen (unread ones still highlighted) until the next fetch; only the badge clears.
  markAllRead: async () => {
    if (get().unreadCount === 0) return
    set({ unreadCount: 0 })
    await notificationsApi.markNotificationsRead()
  },

  reset: () => set({ items: [], unreadCount: 0, loaded: false }),
}))
