import { create } from 'zustand'
import * as organizationsApi from '../api/organizations'
import type { ApiAdminOrganization, ApiDonations, ApiJoinRequest, ApiMember, DonationFilter } from '../api/organizations'

interface OrganizationState {
  members: ApiMember[]
  joinRequests: ApiJoinRequest[]
  adminOrganizations: ApiAdminOrganization[]
  donations: ApiDonations | null
  // What the open Donations page shows, so a realtime event can refresh it. Null when it is closed.
  donationsView: { organizationId: string; filter: DonationFilter } | null
  watchDonations: (organizationId: string, filter: DonationFilter) => Promise<void>
  unwatchDonations: () => void
  refreshDonations: () => Promise<void>
  fetchForMember: (organizationId: string, isOrgAdmin: boolean) => Promise<void>
  approveJoinRequest: (id: string, organizationId: string) => Promise<void>
  declineJoinRequest: (id: string, organizationId: string) => Promise<void>
  changeRole: (organizationId: string, memberId: string, role: ApiMember['role']) => Promise<void>
  fetchForAdmin: () => Promise<void>
  verify: (id: string) => Promise<void>
  decline: (id: string, reason: string) => Promise<void>
  reset: () => void
}

export const useOrganizationStore = create<OrganizationState>()((set, get) => ({
  members: [],
  joinRequests: [],
  adminOrganizations: [],
  donations: null,
  donationsView: null,

  watchDonations: async (organizationId, filter) => {
    set({ donationsView: { organizationId, filter } })
    await get().refreshDonations()
  },

  unwatchDonations: () => set({ donationsView: null }),

  refreshDonations: async () => {
    const view = get().donationsView
    if (!view) return
    const donations = await organizationsApi.listDonations(view.organizationId, view.filter)
    // Ignore an answer that arrives after the filter changed.
    if (get().donationsView === view) set({ donations })
  },

  fetchForMember: async (organizationId, isOrgAdmin) => {
    const [members, joinRequests] = await Promise.all([
      organizationsApi.listMembers(organizationId),
      isOrgAdmin ? organizationsApi.listJoinRequests(organizationId) : Promise.resolve([]),
    ])
    set({ members, joinRequests })
  },

  // The list is reloaded even when the backend refuses (409 already handled), so the screen catches up.
  approveJoinRequest: async (id, organizationId) => {
    try {
      await organizationsApi.approveJoinRequest(id)
    } finally {
      await get().fetchForMember(organizationId, true)
    }
  },

  declineJoinRequest: async (id, organizationId) => {
    try {
      await organizationsApi.declineJoinRequest(id)
    } finally {
      await get().fetchForMember(organizationId, true)
    }
  },

  changeRole: async (organizationId, memberId, role) => {
    set({ members: await organizationsApi.changeMemberRole(organizationId, memberId, role) })
  },

  fetchForAdmin: async () => {
    set({ adminOrganizations: await organizationsApi.listForAdmin() })
  },

  verify: async (id) => {
    try {
      await organizationsApi.verifyOrganization(id)
    } finally {
      await get().fetchForAdmin()
    }
  },

  decline: async (id, reason) => {
    try {
      await organizationsApi.declineOrganization(id, reason)
    } finally {
      await get().fetchForAdmin()
    }
  },

  reset: () => set({ members: [], joinRequests: [], adminOrganizations: [], donations: null, donationsView: null }),
}))
