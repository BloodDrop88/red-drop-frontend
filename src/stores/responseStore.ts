import { create } from 'zustand'
import * as responsesApi from '../api/responses'
import type { DonorResponse } from '../types'
import { useRequestStore } from './requestStore'

interface ResponseState {
  // Donors on requests this user may see (their own, their organization's, or all for an admin).
  responses: DonorResponse[]
  fetchForRequest: (requestId: string) => Promise<void>
  // Donor taps "Yes, I can donate". The backend runs the eligibility, compatibility and availability checks.
  respond: (requestId: string) => Promise<void>
  withdraw: (responseId: string, requestId: string) => Promise<void>
  // Requester, org member or admin confirms the blood arrived. The backend refuses the donor themselves.
  confirm: (responseId: string, requestId: string) => Promise<void>
  // "Not yet": nothing changes, and the requester is asked again later.
  notYet: (responseId: string, requestId: string) => Promise<void>
}

export const useResponseStore = create<ResponseState>()((set, get) => {
  // Statuses and counts on the request change with every response, so it is reloaded after each action.
  async function refreshRequest(requestId: string) {
    await useRequestStore.getState().fetchOne(requestId)
  }

  return {
    responses: [],

    fetchForRequest: async (requestId) => {
      const fresh = (await responsesApi.listForRequest(requestId)).map(responsesApi.toDonorResponse)
      set({ responses: [...get().responses.filter((r) => r.requestId !== requestId), ...fresh] })
    },

    respond: async (requestId) => {
      await responsesApi.respond(requestId)
      await refreshRequest(requestId)
    },

    withdraw: async (responseId, requestId) => {
      await responsesApi.withdraw(responseId)
      await refreshRequest(requestId)
    },

    confirm: async (responseId, requestId) => {
      await responsesApi.confirm(responseId)
      await Promise.all([refreshRequest(requestId), get().fetchForRequest(requestId)])
    },

    notYet: async (responseId, requestId) => {
      await responsesApi.notYet(responseId)
      await get().fetchForRequest(requestId)
    },
  }
})

export function responsesForRequest(responses: DonorResponse[], requestId: string) {
  return responses.filter((r) => r.requestId === requestId)
}

// A response that still counts: on the way or confirmed.
export function isActiveResponse(status: DonorResponse['status']) {
  return status === 'awaiting' || status === 'confirmed'
}
