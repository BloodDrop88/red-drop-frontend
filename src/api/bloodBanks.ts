import { api } from './client'
import type { BloodType, Urgency } from '../types'

export interface ApiBloodBank {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  // On Red Drop with staff who can confirm a donation. Others only get directions, and visits are not counted.
  partner: boolean
  organizationId: string | null
  // Null when the opening hours are not known.
  openNow: boolean | null
  hours: string
  distanceKm: number | null
}

export interface ApiBloodBankDetail extends ApiBloodBank {
  // An open request here this donor could give to, offered instead of a plain walk-in.
  matchingRequest: { id: string; bloodType: BloodType; urgency: Urgency; unitsNeeded: number } | null
}

export type WalkInStatus = 'going' | 'here' | 'donated' | 'ineligible' | 'noshow' | 'expired' | 'cancelled'
export type WalkInOutcome = 'donated' | 'ineligible' | 'noshow'

export interface ApiWalkIn {
  id: string
  bloodBankId: string
  bloodBankName: string
  status: WalkInStatus
  goingAt: string
  arrivedAt: string | null
  expiresAt: string
  resolvedAt: string | null
  donor: { name: string; bloodType: BloodType | null }
  resolvedBy: string | null
}

// Distances are measured from the donor profile's saved location.
export function listBloodBanks(search?: string) {
  return api<ApiBloodBank[]>(search ? `/blood-banks?search=${encodeURIComponent(search)}` : '/blood-banks')
}

export function getBloodBank(id: string) {
  return api<ApiBloodBankDetail>(`/blood-banks/${id}`)
}

export function listMyWalkIns() {
  return api<ApiWalkIn[]>('/me/walk-ins')
}

export function listWalkInsAtDesk(organizationId: string) {
  return api<ApiWalkIn[]>(`/organizations/${organizationId}/walk-ins`)
}

export function startWalkIn(bloodBankId: string) {
  return api<ApiWalkIn>(`/blood-banks/${bloodBankId}/walk-ins`, { method: 'POST' })
}

export function arriveWalkIn(id: string) {
  return api<ApiWalkIn>(`/walk-ins/${id}/arrive`, { method: 'POST' })
}

export function cancelWalkIn(id: string) {
  return api<ApiWalkIn>(`/walk-ins/${id}/cancel`, { method: 'POST' })
}

export function resolveWalkIn(id: string, outcome: WalkInOutcome) {
  return api<ApiWalkIn>(`/walk-ins/${id}/resolve`, { method: 'POST', body: { outcome } })
}
