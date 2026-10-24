import { api } from './client'

export interface ApiOrganization {
  id: string
  name: string
  type: 'hospital' | 'blood_bank' | 'clinic'
  address: string
  phone: string | null
  lat: number
  lng: number
}

// Verified organizations only, for pickers such as the hospital on a new request.
export function listOrganizations(search?: string) {
  return api<ApiOrganization[]>(search ? `/organizations?search=${encodeURIComponent(search)}` : '/organizations')
}
