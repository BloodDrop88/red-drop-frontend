import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { PersonaSwitcher } from './components/dev/PersonaSwitcher'
import Home from './pages/Home'
import Requests from './pages/Requests'
import RequestNew from './pages/RequestNew'
import RequestDetail from './pages/RequestDetail'
import Profile from './pages/Profile'
import Organization from './pages/Organization'
import BloodBanks from './pages/BloodBanks'
import PlaceholderPage from './pages/PlaceholderPage'

export default function App() {
  return (
    <>
      <Routes>
        {/* Primary screens share the header + drawer nav. */}
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="requests" element={<Requests />} />
          <Route path="blood-banks" element={<BloodBanks />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Sub-screens use a back button instead of the header. */}
        <Route path="requests/new" element={<RequestNew />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="profile/organization" element={<Organization />} />

        <Route path="signup" element={<PlaceholderPage title="Sign up" reference="Signup.html" />} />
        <Route path="onboarding">
          <Route path="role" element={<PlaceholderPage showBack title="Choose role" reference="ChooseRole.html" />} />
          <Route path="donor" element={<PlaceholderPage showBack title="Donor profile" reference="DonorSetup.html" />} />
          <Route path="organization" element={<PlaceholderPage showBack title="Organization" reference="OrgSetup.html" />} />
          <Route path="organization/join" element={<PlaceholderPage showBack title="Join organization" reference="JoinOrgRequest.html" />} />
        </Route>

        <Route path="*" element={<PlaceholderPage showBack title="Page not found" />} />
      </Routes>
      <PersonaSwitcher />
    </>
  )
}
