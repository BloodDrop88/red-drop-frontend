import { api } from './client'

// api.md, GET /me/notifications: what the bell lists. The website writes its own texts (lib/notifications.ts).
export interface ApiNotification {
  id: string
  template: string
  params: Record<string, unknown>
  read: boolean
  createdAt: string
}

export interface ApiInbox {
  unreadCount: number
  items: ApiNotification[]
}

export function listNotifications(limit = 50) {
  return api<ApiInbox>(`/me/notifications?limit=${limit}`)
}

// No ids: marks every notification read.
export function markNotificationsRead(ids?: string[]) {
  return api<null>('/me/notifications/read', { method: 'POST', body: ids ? { ids } : {} })
}
