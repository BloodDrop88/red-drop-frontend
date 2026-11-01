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