import { create } from 'zustand'
import { mockUser } from '../mocks/data'
import type { User } from '../types'

interface AuthState {
  user: User | null
  setUser: (user: User | null) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  // Mock: signed in as the design-reference user until auth is wired up.
  user: mockUser,
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}))

// Verified org staff = an *active* membership at any organization. Their
// blood requests skip document upload and admin review.
export const isVerifiedOrgStaff = (user: User | null) =>
  !!user?.memberships.some((m) => m.status === 'active')
