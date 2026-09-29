import { create } from 'zustand'
import { mockRequests } from '../mocks/data'
import type { BloodRequest, BloodType, RequestStatus, Urgency } from '../types'

export interface NewRequestInput {
  bloodType: BloodType
  urgency: Urgency
  units: number
  hospital: string
  notes?: string
  documentName?: string
}

interface RequestState {
  requests: BloodRequest[]
  createRequest: (
    input: NewRequestInput,
    requester: { id: string; isVerifiedOrgStaff: boolean },
  ) => BloodRequest
  setStatus: (id: string, status: RequestStatus) => void
}

export const useRequestStore = create<RequestState>()((set) => ({
  requests: mockRequests,
  createRequest: (input, requester) => {
    // Requests from anyone who isn't verified org staff need hospital
    // documentation and wait for admin approval before broadcasting.
    if (!requester.isVerifiedOrgStaff && !input.documentName) {
      throw new Error('Hospital documentation is required')
    }
    const request: BloodRequest = {
      ...input,
      id: crypto.randomUUID(),
      requesterId: requester.id,
      // Verified org staff broadcast right away; everyone else waits in
      // `pending` for an admin to check the attached document.
      status: requester.isVerifiedOrgStaff ? 'verified' : 'pending',
      createdAt: new Date().toISOString(),
    }
    set((state) => ({ requests: [request, ...state.requests] }))
    return request
  },
  setStatus: (id, status) =>
    set((state) => ({
      requests: state.requests.map((r) => (r.id === id ? { ...r, status } : r)),
    })),
}))

// A request is in the open, alertable feed once an admin (or auto-verify for
// org staff) has verified it, until it's fulfilled or closed.
export function isOpen(request: BloodRequest) {
  return request.status === 'verified' || request.status === 'responding'
}
