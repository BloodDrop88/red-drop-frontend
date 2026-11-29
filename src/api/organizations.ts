import { api } from './client'
import type { ApiMe } from './types'
import type { BloodType } from '../types'

export type OrganizationType = 'hospital' | 'blood_bank' | 'clinic'

export const ORGANIZATION_TYPE_LABEL: Record<OrganizationType, string> = {
  hospital: 'Hospital',
  blood_bank: 'Blood bank',
  clinic: 'Clinic',
}

export interface ApiOrganization {
  id: string
  name: string
  type: OrganizationType
  status: 'pending' | 'verified' | 'declined'
  address: string
  phone: string | null
  lat: number
  lng: number
}

export interface ApiAdminOrganization extends ApiOrganization {
  applicant: { name: string; contact: string } | null
  document: { name: string; mime: string; sizeBytes: number } | null
  declineReason: string | null
  createdAt: string
}

export interface ApiJoinRequest {
  id: string
  organizationId: string
  name: string
  phone: string | null
  staffId: string | null
  title: string | null
  createdAt: string
}

export interface ApiMember {
  id: string
  name: string
  role: 'org_admin' | 'staff'
  title: string | null
  since: string | null
  // The viewer's own row.
  isMe: boolean
}

export type DonationFilter = 'all' | 'donated' | 'notcounted' | 'walkin' | 'request'

export interface ApiDonation {
  id: string
  kind: 'request' | 'walkin'
  outcome: 'donated' | 'ineligible' | 'noshow'
  donor: { name: string; bloodType: BloodType | null }
  handledBy: string | null
  handledAt: string
  requestId: string | null
  bloodBankName: string | null
}

export interface ApiDonations {
  summary: { donated: number; walkIns: number; notCounted: number }
  items: ApiDonation[]
}

export interface RegisterOrganizationBody {
  name: string
  type: OrganizationType
  address: string
  phone: string
  lat?: number
  lng?: number
}

export interface JoinRequestBody {
  phone: string
  staffId?: string
  title: string
}

// Verified organizations only, for pickers such as the hospital on a new request.
export function listOrganizations(search?: string) {
  return api<ApiOrganization[]>(search ? `/organizations?search=${encodeURIComponent(search)}` : '/organizations')
}

export function getOrganization(id: string) {
  return api<ApiOrganization>(`/organizations/${id}`)
}

// With a document the registration goes as a multipart form (fields as text plus the file), otherwise as JSON.
export function registerOrganization(body: RegisterOrganizationBody, document?: File) {
  if (!document) return api<ApiOrganization>('/organizations', { method: 'POST', body })
  const form = new FormData()
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined) form.append(key, String(value))
  }
  form.append('document', document)
  return api<ApiOrganization>('/organizations', { method: 'POST', body: form })
}

export function requestToJoin(organizationId: string, body: JoinRequestBody) {
  return api<ApiMe>(`/organizations/${organizationId}/join-requests`, { method: 'POST', body })
}

export function listJoinRequests(organizationId: string) {
  return api<ApiJoinRequest[]>(`/organizations/${organizationId}/join-requests`)
}

export function listMembers(organizationId: string) {
  return api<ApiMember[]>(`/organizations/${organizationId}/members`)
}

// Org admins only: make a member an admin, or an admin (yourself included) staff. Returns the member list.
export function changeMemberRole(organizationId: string, memberId: string, role: ApiMember['role']) {
  return api<ApiMember[]>(`/organizations/${organizationId}/members/${memberId}/role`, { method: 'POST', body: { role } })
}

export function listDonations(organizationId: string, filter: DonationFilter) {
  return api<ApiDonations>(`/organizations/${organizationId}/donations?filter=${filter}`)
}

// `role: 'org_admin'` is for platform admins approving someone into an organization that has no admin yet.
export function approveJoinRequest(id: string, role: 'staff' | 'org_admin' = 'staff') {
  return api<void>(`/join-requests/${id}/approve`, { method: 'POST', body: { role } })
}

// GET /admin/join-requests: join requests to organizations with no admin, which only a platform admin can decide.
export interface ApiAdminJoinRequest extends ApiJoinRequest {
  organizationName: string
}

export function adminListJoinRequests() {
  return api<ApiAdminJoinRequest[]>('/admin/join-requests')
}

export function declineJoinRequest(id: string) {
  return api<void>(`/join-requests/${id}/decline`, { method: 'POST' })
}

export function leaveMembership() {
  return api<ApiMe>('/me/membership', { method: 'DELETE' })
}

export function listForAdmin() {
  return api<ApiAdminOrganization[]>('/admin/organizations')
}

export function verifyOrganization(id: string) {
  return api<ApiOrganization>(`/admin/organizations/${id}/verify`, { method: 'POST' })
}

export function declineOrganization(id: string, reason: string) {
  return api<ApiOrganization>(`/admin/organizations/${id}/decline`, { method: 'POST', body: { reason } })
}

// A link to open the registration document, which stops working after a few minutes. Admins only.
export function getOrganizationDocumentLink(id: string) {
  return api<{ url: string; expiresAt: string; name: string; mime: string }>(`/admin/organizations/${id}/document`)
}
