import { create } from 'zustand'
import { mockDonorProfile } from '../mocks/data'
import type { DonorProfile } from '../types'

interface DonorState {
  // null = this user has not set up a donor profile (it's optional).
  profile: DonorProfile | null
  setProfile: (profile: DonorProfile | null) => void
  setAvailable: (available: boolean) => void
}

export const useDonorStore = create<DonorState>()((set) => ({
  profile: mockDonorProfile,
  setProfile: (profile) => set({ profile }),
  setAvailable: (available) =>
    set((state) =>
      state.profile ? { profile: { ...state.profile, availableToDonate: available } } : state,
    ),
}))
