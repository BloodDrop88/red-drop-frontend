import type { BloodType } from '../types'

export interface ApiMe {
  id: string
  name: string
  contact: string
  platformRole: 'user' | 'admin'
  donor: null | {
    bloodType: BloodType
    available: boolean
    lastDonationDate: string | null
    eligibleFrom: string | null
    donations: number
    livesImpacted: number
    age: number | null
    weightKg: number | null
    lat: number | null
    lng: number | null
    locationLabel: string | null
  }
  telegram: { linked: boolean; username: string | null }
  membership: null | {
    organizationId: string
    organizationName: string
    role: 'org_admin' | 'staff'
    status: 'pending' | 'active' | 'declined' | 'left'
    title: string | null
    since: string | null
  }
  // A join request or registration declined in the last few days.
  lastDecline: null | { organizationName: string; kind: 'registration' | 'join_request'; reason: string | null }
}

export interface ApiAuthResult {
  token: string
  user: { id: string; name: string; contact: string; platformRole: 'user' | 'admin' }
}

export type ApiProvider = 'google' | 'facebook' | 'telegram'

// From POST /auth/google, /auth/facebook, /auth/telegram and /auth/social/complete.
export type ApiProviderResult =
  | (ApiAuthResult & { isNew: boolean })
  // A new account that still needs an email or phone (Telegram, Facebook without an email).
  | { needsContact: true; signupToken: string; name: string }

// Proof that links a Telegram chat for alerts after signing up with Telegram: the Telegram website login's data, or the
// ticket from logging in through the Telegram app.
export type TelegramLinkProof = TelegramLoginData | { ticket: string }

// POST /auth/telegram/app-login: log in through the Telegram app (the bot asks "Log in to Red Drop? Code 47").
export interface ApiTelegramAppLogin {
  loginId: string
  pollSecret: string
  code: string
  deepLink: string
  expiresAt: string
}

// POST /auth/telegram/app-login/poll. Approved carries the same answer as the other providers, plus the link ticket.
export type ApiTelegramAppLoginPoll =
  | { status: 'waiting' | 'asked' | 'declined' | 'expired' }
  | ({ status: 'approved'; telegramLinkTicket: string } & ApiProviderResult)

// What the Telegram login popup returns. Sent to the backend exactly as received, because Telegram signs every field.
export interface TelegramLoginData {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  photo_url?: string
  auth_date: number
  hash: string
}