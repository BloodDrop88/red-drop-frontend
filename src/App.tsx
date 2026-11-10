import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { RequireAuth } from './routes/RequireAuth'
import { useAuthStore } from './stores/authStore'
import { tokenStorage } from './api/client'
import { connectRealtime, disconnectRealtime } from './realtime/socket'
import { useNotificationStore } from './stores/notificationStore'
import Notifications from './pages/Notifications'
import Home from './pages/Home'
import Requests from './pages/Requests'
import RequestNew from './pages/RequestNew'
import RequestDetail from './pages/RequestDetail'
import Profile from './pages/Profile'
import Organization from './pages/Organization'
import BloodBanks from './pages/BloodBanks'
import WalkIn from './pages/WalkIn'
import Signup from './pages/Signup'
import Login from './pages/Login'
import ChooseRole from './pages/ChooseRole'
import DonorSetup from './pages/DonorSetup'
import OrgSetup from './pages/OrgSetup'
import JoinOrg from './pages/JoinOrg'
import AdminOrganizations from './pages/AdminOrganizations'
import Donations from './pages/Donations'
import Activity from './pages/Activity'
import AdminRequests from './pages/AdminRequests'
import AdminUsers from './pages/AdminUsers'
import Account from './pages/Account'
import PlaceholderPage from './pages/PlaceholderPage'

export default function App() {
  const authStatus = useAuthStore((s) => s.status)

  useEffect(() => {
    // A token saved on an earlier visit: load that user once at start-up.
    const { status, loadMe } = useAuthStore.getState()
    if (status === 'loading') loadMe().catch(() => {})
  }, [])

  // Live updates while signed in; the connection closes on log out.
  useEffect(() => {
    const token = tokenStorage.get()
    if (authStatus !== 'signedIn' || !token) return
    connectRealtime(token)
    // The bell's unread count, once per sign-in; the socket keeps it current after that.
    useNotificationStore.getState().fetch().catch(() => {})
    return disconnectRealtime
  }, [authStatus])

  return (
    <Routes>
      {/* Public screens. */}
      <Route path="signup" element={<Signup />} />
      <Route path="login" element={<Login />} />

      {/* Everything else needs a signed-in user. */}
      <Route element={<RequireAuth />}>
        {/* Primary screens share the header + drawer nav. */}
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="requests" element={<Requests />} />
          <Route path="blood-banks" element={<BloodBanks />} />
          <Route path="profile" element={<Profile />} />
          <Route path="donations" element={<Donations />} />
          <Route path="admin/orgs" element={<AdminOrganizations />} />
          <Route path="admin/requests" element={<AdminRequests />} />
          <Route path="admin/users" element={<AdminUsers />} />
        </Route>

        {/* Sub-screens use a back button instead of the header. */}
        <Route path="requests/new" element={<RequestNew />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="profile/organization" element={<Organization />} />
        <Route path="profile/edit" element={<DonorSetup editing />} />
        <Route path="profile/account" element={<Account />} />
        <Route path="activity" element={<Activity />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="walk-in/:bankId" element={<WalkIn />} />

        <Route path="onboarding">
          <Route path="role" element={<ChooseRole />} />
          <Route path="donor" element={<DonorSetup />} />
          <Route path="organization" element={<OrgSetup />} />
          <Route path="organization/join/:id" element={<JoinOrg />} />
        </Route>
      </Route>

      <Route path="*" element={<PlaceholderPage showBack title="Page not found" />} />
    </Routes>
  )
}