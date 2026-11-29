import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import App from './App'
import { AppLayout } from './components/layout/AppLayout'
import { RequireAuth } from './routes/RequireAuth'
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
import FinishSignup from './pages/FinishSignup'
import ProviderReturn from './pages/ProviderReturn'
import TelegramAppLogin from './pages/TelegramAppLogin'
import Privacy from './pages/Privacy'
import DataDeletion from './pages/DataDeletion'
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

// The whole route tree lives on the data router (rather than in a <Routes> inside App), because only
// routes owned by the router keep the `viewTransition` option of links (page transitions, see index.css).
// App is the root layout: start-up effects, then the matched page.
export const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<App />}>
      {/* Public screens. */}
      <Route path="signup" element={<Signup />} />
      <Route path="login" element={<Login />} />
      {/* Continue with Telegram through the Telegram app. */}
      <Route path="login/telegram" element={<TelegramAppLogin />} />
      {/* The contact step after Continue with Telegram or Facebook. */}
      <Route path="signup/finish" element={<FinishSignup />} />
      {/* Google, Facebook and Telegram send people back here after Continue with …. */}
      <Route path="auth/:provider" element={<ProviderReturn />} />
      {/* Public, so Google and Facebook can link to them. */}
      <Route path="privacy" element={<Privacy />} />
      <Route path="data-deletion" element={<DataDeletion />} />

      {/* Everything else needs a signed-in user. */}
      <Route element={<RequireAuth />}>
        {/* Primary screens share the header + drawer nav. */}
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="requests" element={<Requests />} />
          <Route path="blood-banks" element={<BloodBanks />} />
          <Route path="profile" element={<Profile />} />
          <Route path="donations" element={<Donations />} />
          <Route path="profile/organization" element={<Organization />} />
          <Route path="activity" element={<Activity />} />
          <Route path="community" element={<PlaceholderPage title="Community" />} />
          <Route path="admin/orgs" element={<AdminOrganizations />} />
          <Route path="admin/requests" element={<AdminRequests />} />
          <Route path="admin/users" element={<AdminUsers />} />
        </Route>

        {/* Sub-screens use a back button instead of the header. */}
        <Route path="requests/new" element={<RequestNew />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="profile/edit" element={<DonorSetup editing />} />
        <Route path="profile/account" element={<Account />} />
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
    </Route>,
  ),
)
