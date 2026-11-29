import { create } from 'zustand'
import * as accountApi from '../api/account'
import * as authApi from '../api/auth'
import * as telegramApi from '../api/telegram'
import type { ApiMe, ApiProvider, ApiProviderResult, TelegramLinkProof, TelegramLoginData } from '../api/types'
import { ApiError, tokenStorage } from '../api/client'
import type { User } from '../types'
import { useDonorStore } from './donorStore'
import { useOrganizationStore } from './organizationStore'
import { useWalkInStore } from './walkInStore'
import { useNotificationStore } from './notificationStore'

type AuthStatus = 'loading' | 'signedOut' | 'signedIn'

// What happened after Continue with Google, Facebook or Telegram.
export type ProviderOutcome =
  | { kind: 'signedIn'; isNew: boolean }
  | { kind: 'needsContact'; signupToken: string; name: string }

interface AuthState {
  user: User | null
  status: AuthStatus
  signup: (input: { name: string; contact: string; password: string }) => Promise<void>
  login: (input: { contact: string; password: string }) => Promise<void>
  loginWithProvider: (provider: ApiProvider, credential: string | TelegramLoginData) => Promise<ProviderOutcome>
  applyProviderResult: (result: ApiProviderResult) => Promise<ProviderOutcome>
  completeProviderSignup: (
    input: { signupToken: string; name: string; contact: string },
    telegram?: TelegramLinkProof,
  ) => Promise<{ isNew: boolean }>
  updateAccount: (input: { name: string; contact: string; newPassword?: string; currentPassword?: string }) => Promise<void>
  deleteAccount: (currentPassword?: string) => Promise<void>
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

  loginWithProvider: async (provider, credential) =>
    get().applyProviderResult(await authApi.loginWithProvider(provider, credential)),

  // The backend's answer for any provider (also what logging in through the Telegram app ends with).
  applyProviderResult: async (result) => {
    if ('needsContact' in result) return { kind: 'needsContact', signupToken: result.signupToken, name: result.name }
    tokenStorage.set(result.token)
    await get().loadMe()
    return { kind: 'signedIn', isNew: result.isNew }
  },

  // The contact step after Telegram or Facebook. A new Telegram account also turns on alerts with the same proof;
  // if that fails, the user can still connect Telegram from Profile, so it never blocks signing up.
  completeProviderSignup: async (input, telegram) => {
    const result = await authApi.completeProviderSignup(input)
    if ('needsContact' in result) throw new Error('Something went wrong. Start again.')
    tokenStorage.set(result.token)
    if (telegram && result.isNew) await telegramApi.linkFromLogin(telegram).catch(() => undefined)
    await get().loadMe()
    return { isNew: result.isNew }
  },

  updateAccount: async (input) => {
    const { name, contact } = await accountApi.updateAccount(input)
    set((state) => ({ user: state.user && { ...state.user, name, contact } }))
  },

  deleteAccount: async (currentPassword) => {
    const { ticket } = await accountApi.createDeletionTicket(currentPassword)
    await accountApi.deleteMyAccount(ticket)
    get().logout()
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