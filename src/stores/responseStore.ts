import { create } from 'zustand'
import type { BloodType, DonorResponse } from '../types'
import { useRequestStore } from './requestStore'

interface ResponseState {
  responses: DonorResponse[]
  // Donor taps "Yes, I can donate". The caller (RequestDetail) is
  // responsible for checking eligibility, compatibility and availability
  // first — same 422 checks the real backend will run.
  respond: (requestId: string, donor: { id: string; name: string; bloodType: BloodType }) => void
  withdraw: (id: string) => void
  // Requester/org staff/admin confirms the blood arrived. Never callable by
  // the donor themselves (enforced by the UI only showing this to the owner).
  confirm: (id: string) => void
}

export const useResponseStore = create<ResponseState>()((set, get) => ({
  responses: [],
  respond: (requestId, donor) => {
    const response: DonorResponse = {
      id: crypto.randomUUID(),
      requestId,
      donorId: donor.id,
      donorName: donor.name,
      bloodType: donor.bloodType,
      status: 'awaiting',
      respondedAt: new Date().toISOString(),
    }
    set((state) => ({ responses: [...state.responses, response] }))
  },
  withdraw: (id) =>
    set((state) => ({
      responses: state.responses.map((r) => (r.id === id ? { ...r, status: 'withdrawn' } : r)),
    })),
  confirm: (id) => {
    set((state) => ({
      responses: state.responses.map((r) => (r.id === id ? { ...r, status: 'confirmed' } : r)),
    }))
    const response = get().responses.find((r) => r.id === id)
    if (!response) return
    const request = useRequestStore.getState().requests.find((r) => r.id === response.requestId)
    if (!request) return
    const confirmedCount = get().responses.filter(
      (r) => r.requestId === request.id && r.status === 'confirmed',
    ).length
    if (confirmedCount >= request.units) {
      useRequestStore.getState().setStatus(request.id, 'fulfilled')
    }
  },
}))

export function responsesForRequest(responses: DonorResponse[], requestId: string) {
  return responses.filter((r) => r.requestId === requestId)
}

export function activeResponseFor(responses: DonorResponse[], requestId: string, donorId: string) {
  return responses.find(
    (r) => r.requestId === requestId && r.donorId === donorId && r.status !== 'withdrawn',
  )
}
