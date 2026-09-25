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
}

export type RequestStatus = 'pending_review' | 'verified' | 'responding' | 'fulfilled'

export interface BloodRequest {
  id: string
  requesterId: string
  bloodType: BloodType
  urgency: Urgency
  units: number
  hospital: string
  notes?: string
  documentName?: string
  status: RequestStatus
  createdAt: string
  // Distance from the viewer; the backend will compute this per user.
  distanceKm?: number
}
