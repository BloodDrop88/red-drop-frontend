// Mock data taken from the design-reference screens. Replace with real
// fetches once the API contract is agreed with the backend.
import type { BloodBank, BloodRequest, DonorProfile, User, WalkIn } from '../types'

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

export const mockUser: User = {
  id: 'u1',
  name: 'Sophea Chan',
  contact: 'sophea@email.com',
  role: 'user',
  memberships: [],
}

// Same identity, but with an active organization membership — lets the demo
// persona switcher show the "verified staff skip the document" path without
// a second account or real auth.
export const mockStaffUser: User = {
  ...mockUser,
  memberships: [
    {
      orgId: 'o1',
      orgName: 'Calmette Hospital',
      level: 'staff',
      status: 'active',
      position: 'Nurse',
      memberSince: '2026-08-01',
    },
  ],
}

export const mockAdminUser: User = { ...mockUser, role: 'admin' }

export const ORG_DIRECTORY: Record<string, { type: string; address: string; phone: string }> = {
  o1: { type: 'Public hospital', address: '3 Monivong Blvd, Phnom Penh', phone: '+855 23 426 948' },
}

export const mockDonorProfile: DonorProfile = {
  bloodType: 'O+',
  location: 'Phnom Penh',
  availableToDonate: true,
  telegramHandle: 'sophea_c',
  donations: 7,
  livesImpacted: 21,
  lastDonation: '2026-07-01',
}

export const HOSPITALS = [
  'Calmette Hospital',
  'Khmer-Soviet Friendship Hospital',
  'Preah Kossamak Hospital',
  'Royal Phnom Penh Hospital',
]

export const mockBloodBanks: BloodBank[] = [
  {
    id: 'b1',
    name: 'Calmette Hospital Blood Bank',
    address: '3 Monivong Blvd, Phnom Penh',
    distanceKm: 2.1,
    openNow: true,
    hoursLabel: 'Closes 5:00 PM',
    partner: true,
    orgId: 'o1',
  },
  {
    id: 'b2',
    name: 'Khmer-Soviet Friendship Hospital',
    address: 'Russian Federation Blvd, Phnom Penh',
    distanceKm: 3.4,
    openNow: true,
    hoursLabel: 'Closes 8:00 PM',
    partner: false,
  },
  {
    id: 'b3',
    name: 'National Blood Transfusion Centre (NBTC)',
    address: 'Kim Il Sung Blvd, Phnom Penh',
    distanceKm: 4.0,
    openNow: false,
    hoursLabel: 'Opens 7:00 AM Mon',
    partner: true,
  },
  {
    id: 'b4',
    name: 'Preah Kossamak Hospital',
    address: 'Confederation de la Russie St, Phnom Penh',
    distanceKm: 6.8,
    openNow: true,
    hoursLabel: 'Closes 4:30 PM',
    partner: false,
  },
]

export const mockWalkIns: WalkIn[] = [
  {
    id: 'w1',
    bloodBankId: 'b1',
    bloodBankName: 'Calmette Hospital Blood Bank',
    donorId: 'u5',
    donorName: 'Sokun Meas',
    bloodType: 'A+',
    status: 'here',
    createdAt: minutesAgo(8),
  },
]

export const mockRequests: BloodRequest[] = [
  {
    id: 'r1',
    requesterId: 'u2',
    bloodType: 'O+',
    urgency: 'urgent',
    units: 2,
    hospital: 'Calmette Hospital',
    notes: 'Needed before surgery tomorrow morning.',
    status: 'verified',
    createdAt: minutesAgo(12),
    distanceKm: 3.2,
  },
  {
    id: 'r2',
    requesterId: 'u3',
    bloodType: 'A-',
    urgency: 'critical',
    units: 3,
    hospital: 'Khmer-Soviet Hospital',
    status: 'responding',
    createdAt: minutesAgo(25),
    distanceKm: 5.1,
  },
  {
    id: 'r3',
    requesterId: 'u4',
    bloodType: 'B+',
    urgency: 'normal',
    units: 1,
    hospital: 'Preah Kossamak Hospital',
    status: 'verified',
    createdAt: minutesAgo(60),
    distanceKm: 6.8,
  },
]
