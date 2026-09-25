// Mock data taken from the design-reference screens. Replace with real
// fetches once the API contract is agreed with the backend.
import type { BloodRequest, DonorProfile, User } from '../types'

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

export const mockUser: User = {
  id: 'u1',
  name: 'Sophea Chan',
  contact: 'sophea@email.com',
  role: 'user',
  memberships: [],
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
