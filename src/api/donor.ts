import { api } from './client'
import type { ApiMe } from './types'
import type { BloodType } from '../types'

export interface DonorProfileInput {
  bloodType: BloodType
  age: number | null
  weightKg: number | null
  lat: number | null
  lng: number | null
  locationLabel: string | null
}

// Both return the full GET /me shape, so the stores can refresh from the answer.
export function saveDonorProfile(input: DonorProfileInput) {
  return api<ApiMe>('/me/donor-profile', { method: 'PUT', body: input })
}

export function setAvailability(available: boolean) {
  return api<ApiMe>('/me/availability', { method: 'PATCH', body: { available } })
}