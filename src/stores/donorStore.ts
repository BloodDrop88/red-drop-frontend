import { create } from 'zustand'
import { toDonorProfile } from '../api/auth'
import * as donorApi from '../api/donor'
import type { DonorProfile } from '../types'

interface DonorState {
  // null = this user has not set up a donor profile (it's optional).
  profile: DonorProfile | null
  // Why the last availability change failed (for example cooling-off), shown next to the toggle.
  availabilityError: string | null
  setProfile: (profile: DonorProfile | null) => void
  setAvailable: (available: boolean) => Promise<void>
}

export const useDonorStore = create<DonorState>()((set, get) => ({
  profile: null,
  availabilityError: null,
  setProfile: (profile) => set({ profile, availabilityError: null }),
  setAvailable: async (available) => {
    const previous = get().profile
    if (!previous) return
    // Flip the switch straight away, then undo it if the backend says no.
    set({ profile: { ...previous, availableToDonate: available }, availabilityError: null })
    try {
      set({ profile: toDonorProfile(await donorApi.setAvailability(available)) })
    } catch (err) {
      set({
        profile: previous,
        availabilityError: err instanceof Error ? err.message : 'Could not change your availability.',
      })
    }
  },
}))