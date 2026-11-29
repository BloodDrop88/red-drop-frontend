import { api } from './client'
import type {
  ApiAuthResult,
  ApiMe,
  ApiProvider,
  ApiProviderResult,
  ApiTelegramAppLogin,
  ApiTelegramAppLoginPoll,
  TelegramLoginData,
} from './types'
import type { DonorProfile, User } from '../types'

export function signup(input: { name: string; contact: string; password: string }) {
  return api<ApiAuthResult>('/auth/signup', { method: 'POST', body: input })
}

export function login(input: { contact: string; password: string }) {
  return api<ApiAuthResult>('/auth/login', { method: 'POST', body: input })
}

// `credential` is Google's ID token, Facebook's access token, or the Telegram popup's data.
export function loginWithProvider(provider: ApiProvider, credential: string | TelegramLoginData) {
  const body =
    provider === 'google' ? { idToken: credential } : provider === 'facebook' ? { accessToken: credential } : credential
  return api<ApiProviderResult>(`/auth/${provider}`, { method: 'POST', body })
}

export function startTelegramAppLogin() {
  return api<ApiTelegramAppLogin>('/auth/telegram/app-login', { method: 'POST' })
}

export function pollTelegramAppLogin(input: { loginId: string; pollSecret: string }) {
  return api<ApiTelegramAppLoginPoll>('/auth/telegram/app-login/poll', { method: 'POST', body: input })
}

export function completeProviderSignup(input: { signupToken: string; name: string; contact: string }) {
  return api<ApiProviderResult>('/auth/social/complete', { method: 'POST', body: input })
}

export function getMe() {
  return api<ApiMe>('/me')
}

// The backend speaks api.md; the screens still use src/types.ts. These two functions translate between them.
export function toUser(me: ApiMe): User {
  const m = me.membership
  return {
    id: me.id,
    name: me.name,
    contact: me.contact,
    role: me.platformRole,
    telegram: me.telegram,
    lastDecline: me.lastDecline ?? undefined,
    memberships:
      m && (m.status === 'pending' || m.status === 'active')
        ? [{ orgId: m.organizationId, orgName: m.organizationName, level: m.role, status: m.status, position: m.title ?? '', memberSince: m.since ?? undefined }]
        : [],
  }
}

export function toDonorProfile(me: ApiMe): DonorProfile | null {
  const d = me.donor
  if (!d) return null
  return {
    bloodType: d.bloodType,
    location: d.locationLabel ?? '',
    availableToDonate: d.available,
    telegramHandle: me.telegram.username ?? undefined,
    donations: d.donations,
    livesImpacted: d.livesImpacted,
    lastDonation: d.lastDonationDate ?? undefined,
    age: d.age,
    weightKg: d.weightKg,
    lat: d.lat,
    lng: d.lng,
  }
}