import { create } from 'zustand'
import { ApiError } from '../api/client'
import * as requestsApi from '../api/requests'
import type { BloodRequest } from '../types'

export type { NewRequestBody as NewRequestInput } from '../api/requests'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface RequestState {
  // One cache of every request this user has loaded (feed, their own, admin lists, single requests).
  requests: BloodRequest[]
  feedStatus: LoadStatus
  feedError: string | null
  fetchFeed: () => Promise<void>
  // Returns null when the request does not exist or this user may not see it.
  fetchOne: (id: string) => Promise<BloodRequest | null>
  fetchMine: () => Promise<void>
  fetchForAdmin: (status?: requestsApi.AdminRequestFilter, options?: { stale?: boolean }) => Promise<void>
  createRequest: (input: requestsApi.NewRequestBody, document?: File) => Promise<BloodRequest>
  cancel: (id: string) => Promise<void>
  approve: (id: string) => Promise<void>
  reject: (id: string, reason: string) => Promise<void>
  confirmWaiting: (id: string) => Promise<void>
  closeStale: (id: string) => Promise<void>
  adminStats: requestsApi.ApiAdminStats | null
  fetchAdminStats: () => Promise<void>
}

// Replace cached copies with fresh ones and add new ones.
function upsert(cached: BloodRequest[], fresh: BloodRequest[]) {
  const freshById = new Map(fresh.map((r) => [r.id, r]))
  const kept = cached.filter((r) => !freshById.has(r.id))
  return [...fresh, ...kept]
}

export const useRequestStore = create<RequestState>()((set, get) => {
  async function saveFrom(call: Promise<requestsApi.ApiRequest>) {
    const request = requestsApi.toBloodRequest(await call)
    set({ requests: upsert(get().requests, [request]) })
    return request
  }

  return {
    requests: [],
    feedStatus: 'idle',
    feedError: null,
    adminStats: null,

    fetchAdminStats: async () => {
      set({ adminStats: await requestsApi.getAdminStats() })
    },

    fetchFeed: async () => {
      set({ feedStatus: 'loading', feedError: null })
      try {
        const feed = (await requestsApi.listFeed()).map(requestsApi.toBloodRequest)
        // The feed is the full list of open requests, so drop open ones it no longer has (cancelled, fulfilled, expired).
        const others = get().requests.filter((r) => !isOpen(r))
        set({ requests: upsert(others, feed), feedStatus: 'ready' })
      } catch (err) {
        set({ feedStatus: 'error', feedError: err instanceof Error ? err.message : 'Could not load requests.' })
      }
    },

    fetchOne: async (id) => {
      try {
        return await saveFrom(requestsApi.getRequest(id))
      } catch (err) {
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return null
        throw err
      }
    },

    fetchMine: async () => {
      const mine = (await requestsApi.listMine()).map(requestsApi.toBloodRequest)
      set({ requests: upsert(get().requests, mine) })
    },

    fetchForAdmin: async (status, options) => {
      const list = (await requestsApi.listForAdmin(status, options)).map(requestsApi.toBloodRequest)
      set({ requests: upsert(get().requests, list) })
    },

    createRequest: (input, document) => saveFrom(requestsApi.createRequest(input, document)),
    cancel: async (id) => {
      await saveFrom(requestsApi.cancelRequest(id))
    },
    approve: async (id) => {
      await saveFrom(requestsApi.approveRequest(id))
    },
    reject: async (id, reason) => {
      await saveFrom(requestsApi.rejectRequest(id, reason))
    },
    confirmWaiting: async (id) => {
      await saveFrom(requestsApi.confirmWaiting(id))
    },
    closeStale: async (id) => {
      await saveFrom(requestsApi.closeStale(id))
    },
  }
})

// A request is in the open, alertable feed once an admin (or auto-verify for
// org staff) has verified it, until it's fulfilled or closed.
export function isOpen(request: BloodRequest) {
  return request.status === 'verified' || request.status === 'responding'
}
