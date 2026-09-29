import { create } from 'zustand'
import { mockAdminUser, mockStaffUser, mockUser } from '../mocks/data'
import type { User } from '../types'

export type PersonaKey = 'user' | 'staff' | 'admin'

// Same account (id 'u1'), three shapes — swapping between them stands in for
// real auth/persona switching until the backend and login exist.
const PERSONA_USERS: Record<PersonaKey, User> = {
  user: mockUser,
  staff: mockStaffUser,
  admin: mockAdminUser,
}

interface AuthState {
  user: User | null
  persona: PersonaKey
  setUser: (user: User | null) => void
  setPersona: (persona: PersonaKey) => void
  logout: () => void
  leaveOrg: (orgId: string) => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  // Mock: signed in as the design-reference user until auth is wired up.
  user: mockUser,
  persona: 'user',
  setUser: (user) => set({ user }),
  setPersona: (persona) => set({ user: PERSONA_USERS[persona], persona }),
  logout: () => set({ user: null }),
  leaveOrg: (orgId) =>
    set((state) =>
      state.user
        ? { user: { ...state.user, memberships: state.user.memberships.filter((m) => m.orgId !== orgId) } }
        : state,
    ),
}))

// Verified org staff = an *active* membership at any organization. Their
// blood requests skip document upload and admin review.
export const isVerifiedOrgStaff = (user: User | null) =>
  !!user?.memberships.some((m) => m.status === 'active')
