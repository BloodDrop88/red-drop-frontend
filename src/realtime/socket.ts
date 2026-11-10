import { io, type Socket } from 'socket.io-client'
import * as authApi from '../api/auth'
import { useAuthStore } from '../stores/authStore'
import { useOrganizationStore } from '../stores/organizationStore'
import { useRequestStore } from '../stores/requestStore'
import { useResponseStore } from '../stores/responseStore'
import { useWalkInStore } from '../stores/walkInStore'
import { useNotificationStore } from '../stores/notificationStore'

// frontend-guide.md, realtime: events carry only ids, so the screens refetch through the API
// (which applies this user's permissions) instead of trusting anything in the event.

// The Socket.IO server sits on the gateway's origin, next to /api/v1.
const SOCKET_URL = new URL(import.meta.env.VITE_API_URL as string).origin
// Several events often arrive together (a request and its donors), so list refreshes wait for a quiet moment.
const LIST_REFRESH_DELAY_MS = 400

let socket: Socket | null = null
let listTimer: ReturnType<typeof setTimeout> | undefined

function ignore() {}

// The lists this user can see: the open feed, and their own requests or the admin queues.
function refreshListsSoon() {
  clearTimeout(listTimer)
  listTimer = setTimeout(() => {
    const requests = useRequestStore.getState()
    const user = useAuthStore.getState().user
    requests.fetchFeed().catch(ignore)
    if (user?.role === 'admin') {
      requests.fetchForAdmin('pending').catch(ignore)
      requests.fetchForAdmin(undefined, { stale: true }).catch(ignore)
      requests.fetchAdminStats().catch(ignore)
    } else {
      requests.fetchMine().catch(ignore)
    }
  }, LIST_REFRESH_DELAY_MS)
}

function onRequestUpdated({ id }: { id: string }) {
  const requests = useRequestStore.getState()
  // A request already on screen is refetched straight away, with its donors if this user may see them.
  if (requests.requests.some((r) => r.id === id)) {
    requests.fetchOne(id).catch(ignore)
    const responses = useResponseStore.getState()
    if (responses.responses.some((r) => r.requestId === id)) responses.fetchForRequest(id).catch(ignore)
  }
  refreshListsSoon()
  useOrganizationStore.getState().refreshDonations().catch(ignore)
}

// Their own profile changed, for example a donation was confirmed: refresh the user and donor profile.
function onMeUpdated() {
  authApi.getMe().then(useAuthStore.getState().applyMe).catch(ignore)
}

// Members, join requests or registrations changed: refresh what this user may see.
function onOrgUpdated() {
  const user = useAuthStore.getState().user
  const organizations = useOrganizationStore.getState()
  if (user?.role === 'admin') {
    organizations.fetchForAdmin().catch(ignore)
    useRequestStore.getState().fetchAdminStats().catch(ignore)
    return
  }
  const membership = user?.memberships.find((m) => m.status === 'active')
  if (membership) organizations.fetchForMember(membership.orgId, membership.level === 'org_admin').catch(ignore)
}

// A walk-in moved on: the donor's own list, and the desk if this user is staff.
function onWalkInUpdated() {
  const walkIns = useWalkInStore.getState()
  walkIns.fetchMine().catch(ignore)
  const membership = useAuthStore.getState().user?.memberships.find((m) => m.status === 'active')
  if (membership) walkIns.fetchDesk(membership.orgId).catch(ignore)
  useOrganizationStore.getState().refreshDonations().catch(ignore)
}

// Something new for this user's bell: refetch the list and the unread count.
function onInboxUpdated() {
  useNotificationStore.getState().fetch().catch(ignore)
}

export function connectRealtime(token: string) {
  disconnectRealtime()
  socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'] })
  socket.on('request:updated', onRequestUpdated)
  socket.on('feed:new', refreshListsSoon)
  socket.on('me:updated', onMeUpdated)
  socket.on('org:updated', onOrgUpdated)
  socket.on('walkin:updated', onWalkInUpdated)
  socket.on('inbox:updated', onInboxUpdated)
}

export function disconnectRealtime() {
  clearTimeout(listTimer)
  socket?.disconnect()
  socket = null
}
