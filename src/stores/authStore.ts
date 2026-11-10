import { create } from 'zustand'
import * as accountApi from '../api/account'
import * as authApi from '../api/auth'
import type { ApiMe } from '../api/types'
import { ApiError, tokenStorage } from '../api/client'
import type { User } from '../types'
import { useDonorStore } from './donorStore'
import { useOrganizationStore } from './organizationStore'
import { useWalkInStore } from './walkInStore'
import { useNotificationStore } from './notificationStore'

type AuthStatus = 'loading' | 'signedOut' | 'signedIn'

interface AuthState {
  user: User | null
  status: AuthStatus
  signup: (input: { name: string; contact: string; password: string }) => Promise<void>
  login: (input: { contact: string; password: string }) => Promise<void>
  updateAccount: (input: { name: string; contact: string; newPassword?: string; currentPassword?: string }) => Promise<void>
  loadMe: () => Promise<void>
  applyMe: (me: ApiMe) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  // With a saved token we start in 'loading' until GET /me answers.
  status: tokenStorage.get() ? 'loading' : 'signedOut',

  signup: async (input) => {
    const { token } = await authApi.signup(input)
    tokenStorage.set(token)
    await get().loadMe()
  },

  login: async (input) => {
    const { token } = await authApi.login(input)
    tokenStorage.set(token)
    await get().loadMe()
  },

  updateAccount: async (input) => {
    const { name, contact } = await accountApi.updateAccount(input)
    set((state) => ({ user: state.user && { ...state.user, name, contact } }))
  },

  loadMe: async () => {
    try {
      get().applyMe(await authApi.getMe())
    } catch (err) {
      // A rejected token means logging in again; other errors keep the token for the next try.
      if (err instanceof ApiError && err.status === 401) tokenStorage.clear()
      set({ user: null, status: 'signedOut' })
      throw err
    }
  },

  // Any endpoint that answers with the /me shape refreshes the signed-in user and their donor profile.
  applyMe: (me) => {
    useDonorStore.getState().setProfile(authApi.toDonorProfile(me))
    set({ user: authApi.toUser(me), status: 'signedIn' })
  },

  logout: () => {
    tokenStorage.clear()
    useDonorStore.getState().setProfile(null)
    useOrganizationStore.getState().reset()
    useWalkInStore.getState().reset()
    useNotificationStore.getState().reset()
    set({ user: null, status: 'signedOut' })
  },
}))

// Verified org staff = an *active* membership at any organization. Their
// blood requests skip document upload and admin review.
export const isVerifiedOrgStaff = (user: User | null) =>
  !!user?.memberships.some((m) => m.status === 'active')