import { create } from 'zustand'
import * as bloodBanksApi from '../api/bloodBanks'
import type { ApiWalkIn, WalkInOutcome } from '../api/bloodBanks'

interface WalkInState {
  // The donor's own walk-ins, newest first.
  mine: ApiWalkIn[]
  // Donors at the desk of this user's organization.
  desk: ApiWalkIn[]
  fetchMine: () => Promise<void>
  fetchDesk: (organizationId: string) => Promise<void>
  start: (bloodBankId: string) => Promise<void>
  arrive: (id: string) => Promise<void>
  cancel: (id: string) => Promise<void>
  // The first tap decides. The list is reloaded even when the backend refuses (409 already handled).
  resolve: (id: string, outcome: WalkInOutcome, organizationId: string) => Promise<void>
  reset: () => void
}

export const useWalkInStore = create<WalkInState>()((set, get) => ({
  mine: [],
  desk: [],

  fetchMine: async () => {
    set({ mine: await bloodBanksApi.listMyWalkIns() })
  },

  fetchDesk: async (organizationId) => {
    set({ desk: await bloodBanksApi.listWalkInsAtDesk(organizationId) })
  },

  start: async (bloodBankId) => {
    await bloodBanksApi.startWalkIn(bloodBankId)
    await get().fetchMine()
  },

  arrive: async (id) => {
    try {
      await bloodBanksApi.arriveWalkIn(id)
    } finally {
      await get().fetchMine()
    }
  },

  cancel: async (id) => {
    try {
      await bloodBanksApi.cancelWalkIn(id)
    } finally {
      await get().fetchMine()
    }
  },

  resolve: async (id, outcome, organizationId) => {
    try {
      await bloodBanksApi.resolveWalkIn(id, outcome)
    } finally {
      await get().fetchDesk(organizationId)
    }
  },

  reset: () => set({ mine: [], desk: [] }),
}))
