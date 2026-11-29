import { api } from './client'
import type { BloodRequest, BloodType, RequestStatus, ResponseStatus, Urgency } from '../types'

// The Request shape in docs/api.md.
export interface ApiRequest {
  id: string
  status: RequestStatus
  bloodType: BloodType
  urgency: Urgency
  unitsNeeded: number
  unitsConfirmed: number
  respondingCount: number
  // How many donors were sent a Telegram alert.
  alertedCount: number
  hospital: { id: string; name: string; address: string; phone: string | null; lat: number; lng: number }
  distanceKm: number | null
  notes: string | null
  stale: boolean
  reachedStage: 'pending' | 'verified' | 'responding' | null
  rejectReason: string | null
  createdAt: string
  verifiedAt: string | null
  expiresAt: string | null
  closedAt: string | null
  owner: { kind: 'organization' | 'user'; name: string }
  isMine: boolean
  myResponse: { id: string; status: ResponseStatus } | null
  document: { name: string; mime: string; sizeBytes: number; verified: boolean } | null
}

export interface NewRequestBody {
  bloodType: BloodType
  urgency: Urgency
  unitsNeeded: number
  hospitalId?: string
  notes?: string
}

// Admin filters: any status, or the groups on the All requests screen.
export type AdminRequestFilter = RequestStatus | 'open' | 'closed'

// The feed's distances are measured from the donor profile's saved location.
export function listFeed() {
  return api<ApiRequest[]>('/requests')
}

export function getRequest(id: string) {
  return api<ApiRequest>(`/requests/${id}`)
}

export function listMine() {
  return api<ApiRequest[]>('/me/requests')
}

// `stale` keeps only requests waiting for an admin (the "Need confirmation" list).
export function listForAdmin(status?: AdminRequestFilter, { stale = false }: { stale?: boolean } = {}) {
  const query = new URLSearchParams({ ...(status && { status }), ...(stale && { stale: 'true' }) }).toString()
  return api<ApiRequest[]>(query ? `/admin/requests?${query}` : '/admin/requests')
}

// Admin, on a stale request: confirm every donation still waiting.
export function confirmWaiting(id: string) {
  return api<ApiRequest>(`/admin/requests/${id}/confirm`, { method: 'POST' })
}

// Admin, on a stale request: close it as expired.
export function closeStale(id: string) {
  return api<ApiRequest>(`/admin/requests/${id}/close`, { method: 'POST' })
}

// With a hospital document the request goes as a multipart form (fields as text plus the file), otherwise as JSON.
export function createRequest(body: NewRequestBody, document?: File) {
  if (!document) return api<ApiRequest>('/requests', { method: 'POST', body })
  const form = new FormData()
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined) form.append(key, String(value))
  }
  form.append('document', document)
  return api<ApiRequest>('/requests', { method: 'POST', body: form })
}

// A link to open the document, which stops working after a few minutes. Owner and admins only.
export function getDocumentLink(id: string) {
  return api<{ url: string; expiresAt: string; name: string; mime: string }>(`/requests/${id}/document`)
}

export function cancelRequest(id: string) {
  return api<ApiRequest>(`/requests/${id}/cancel`, { method: 'POST' })
}

export function approveRequest(id: string) {
  return api<ApiRequest>(`/admin/requests/${id}/approve`, { method: 'POST' })
}

export function rejectRequest(id: string, reason: string) {
  return api<ApiRequest>(`/admin/requests/${id}/reject`, { method: 'POST', body: { reason } })
}

export interface ApiAdminStats {
  requestsToReview: number
  needConfirmation: number
  organizationsToVerify: number
  // Join requests to organizations with no admin, which a platform admin decides.
  joinRequestsToReview: number
  donorsAlertedToday: number
  requestsPerDay: { date: string; requests: number }[]
}

export function getAdminStats() {
  return api<ApiAdminStats>('/admin/stats')
}

// Translates the API shape into the BloodRequest the screens use.
export function toBloodRequest(r: ApiRequest): BloodRequest {
  return {
    id: r.id,
    bloodType: r.bloodType,
    urgency: r.urgency,
    units: r.unitsNeeded,
    hospital: r.hospital.name,
    hospitalAddress: r.hospital.address,
    notes: r.notes ?? undefined,
    documentName: r.document?.name,
    documentVerified: r.document?.verified,
    status: r.status,
    createdAt: r.createdAt,
    distanceKm: r.distanceKm ?? undefined,
    isMine: r.isMine,
    ownerName: r.owner.name,
    rejectReason: r.rejectReason ?? undefined,
    reachedStage: r.reachedStage ?? undefined,
    expiresAt: r.expiresAt ?? undefined,
    alertedCount: r.alertedCount,
    stale: r.stale,
    unitsConfirmed: r.unitsConfirmed,
    respondingCount: r.respondingCount,
    hospitalPhone: r.hospital.phone ?? undefined,
    hospitalLat: r.hospital.lat,
    hospitalLng: r.hospital.lng,
    myResponse: r.myResponse ?? undefined,
  }
}
