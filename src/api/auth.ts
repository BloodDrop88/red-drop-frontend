import { api } from './client'
import type { ApiAuthResult, ApiMe } from './types'
import type { DonorProfile, User } from '../types'

export function signup(input: { name: string; contact: string; password: string }) {
  return api<ApiAuthResult>('/auth/signup', { method: 'POST', body: input })
}

export function login(input: { contact: string; password: string }) {
  return api<ApiAuthResult>('/auth/login', { method: 'POST', body: input })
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