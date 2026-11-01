export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const
export type BloodType = (typeof BLOOD_TYPES)[number]

export type Urgency = 'normal' | 'urgent' | 'critical'

// Accounts are only Admin or User. Being a donor or org staff is optional
// data hanging off a User, never a separate account type.
export type Role = 'admin' | 'user'

export interface User {
  id: string
  name: string
  contact: string
  role: Role
  memberships: OrgMembership[]
  telegram?: { linked: boolean; username: string | null }
  lastDecline?: { organizationName: string; kind: 'registration' | 'join_request'; reason: string | null }
}

export type MembershipLevel = 'org_admin' | 'staff'
export type MembershipStatus = 'pending' | 'active'

export interface OrgMembership {
  orgId: string
  orgName: string
  level: MembershipLevel
  status: MembershipStatus
  position: string
  staffId?: string
  memberSince?: string
}

export interface DonorProfile {
  bloodType: BloodType
  location: string
  availableToDonate: boolean
  telegramHandle?: string
  donations: number
  livesImpacted: number
  lastDonation?: string
  age: number | null
  weightKg: number | null
  lat: number | null
  lng: number | null
}

// Matches docs/api.md's requestStatus enum exactly (the frontend never invents API shapes).
export type RequestStatus =
  | 'pending'
  | 'verified'
  | 'responding'
  | 'fulfilled'
  | 'rejected'
  | 'cancelled'
  | 'expired'

export interface BloodRequest {
  id: string
  // Only in mock data; the API says whether a request is yours with `isMine` instead.
  requesterId?: string
  bloodType: BloodType
  urgency: Urgency
  units: number
  hospital: string
  notes?: string
  documentName?: string
  // The admin approved the request after checking the document.
  documentVerified?: boolean
  status: RequestStatus
  createdAt: string
  // Distance from the viewer; the backend will compute this per user.
  distanceKm?: number
  // From the API (docs/api.md Request shape).
  isMine?: boolean
  hospitalAddress?: string
  ownerName?: string
  rejectReason?: string
  // For a closed request: the status it had when it closed, so the timeline can show where it stopped.
  reachedStage?: 'pending' | 'verified' | 'responding'
  expiresAt?: string
  alertedCount?: number
  // A donor is on the way but nobody answered "Did you receive the blood?" for 24 hours: an admin decides.
  stale?: boolean
  unitsConfirmed?: number
  respondingCount?: number
  hospitalPhone?: string
  hospitalLat?: number
  hospitalLng?: number
  // The viewer's own latest response to this request, if they have responded.
  myResponse?: { id: string; status: ResponseStatus }
}

// Matches docs/api.md's responseStatus enum.
export type ResponseStatus = 'awaiting' | 'confirmed' | 'withdrawn' | 'noshow' | 'void'

export interface DonorResponse {
  id: string
  requestId: string
  // Only in mock data; the API never shows a donor's id to the requester.
  donorId?: string
  donorName: string
  bloodType: BloodType
  status: ResponseStatus
  respondedAt: string
}
