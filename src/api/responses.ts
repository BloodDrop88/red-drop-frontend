import { api } from './client'
import type { BloodType, DonorResponse, ResponseStatus } from '../types'

// The Response shape in docs/api.md.
export interface ApiResponse {
  id: string
  requestId: string
  status: ResponseStatus
  donor: { name: string; bloodType: BloodType }
  respondedAt: string
  confirmedAt: string | null
  confirmedBy: string | null
}

// Donor: "Yes, I can donate". 422 with the reason when not eligible, compatible or available.
export function respond(requestId: string) {
  return api<ApiResponse>(`/requests/${requestId}/responses`, { method: 'POST' })
}

// Requester, their organization or an admin: the donors on a request.
export function listForRequest(requestId: string) {
  return api<ApiResponse[]>(`/requests/${requestId}/responses`)
}

export function withdraw(responseId: string) {
  return api<ApiResponse>(`/responses/${responseId}/withdraw`, { method: 'POST' })
}

// "Yes, received". 403 for the donor themselves.
export function confirm(responseId: string) {
  return api<ApiResponse>(`/responses/${responseId}/confirm`, { method: 'POST' })
}

export function toDonorResponse(r: ApiResponse): DonorResponse {
  return {
    id: r.id,
    requestId: r.requestId,
    donorName: r.donor.name,
    bloodType: r.donor.bloodType,
    status: r.status,
    respondedAt: r.respondedAt,
  }
}
