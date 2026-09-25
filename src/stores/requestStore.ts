import { create } from 'zustand'
import { mockRequests } from '../mocks/data'
import type { BloodRequest, BloodType, Urgency } from '../types'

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
      status: requester.isVerifiedOrgStaff ? 'verified' : 'pending_review',
      createdAt: new Date().toISOString(),
    }
    set((state) => ({ requests: [request, ...state.requests] }))
    return request
  },
}))
