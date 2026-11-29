import { api } from './client'
import type { ApiMe, TelegramLinkProof } from './types'

export interface ApiLinkToken {
  token: string
  // t.me/<bot>?start=<token>: opens the bot, and tapping Start links this account.
  deepLink: string
  expiresAt: string
}

export function createLinkToken() {
  return api<ApiLinkToken>('/me/telegram/link-token', { method: 'POST' })
}

// After signing up with Telegram: the same proof links the chat, so alerts work with no Connect step.
export function linkFromLogin(data: TelegramLinkProof) {
  return api<ApiMe>('/me/telegram/login', { method: 'POST', body: data })
}

export function unlinkTelegram() {
  return api<null>('/me/telegram', { method: 'DELETE' })
}
