import { api } from './client'

export interface ApiLinkToken {
  token: string
  // t.me/<bot>?start=<token>: opens the bot, and tapping Start links this account.
  deepLink: string
  expiresAt: string
}

export function createLinkToken() {
  return api<ApiLinkToken>('/me/telegram/link-token', { method: 'POST' })
}

export function unlinkTelegram() {
  return api<null>('/me/telegram', { method: 'DELETE' })
}
