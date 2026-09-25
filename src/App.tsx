import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import Home from './pages/Home'
import PlaceholderPage from './pages/PlaceholderPage'

export default function App() {
  return (
    <Routes>
      {/* Primary screens share the header + drawer nav. */}
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="requests" element={<PlaceholderPage title="Requests" reference="Requests.html" />} />
        <Route path="profile" element={<PlaceholderPage title="Profile" reference="Profile.html" />} />
      </Route>

      {/* Sub-screens use a back button instead of the header. */}
      <Route path="requests/new" element={<PlaceholderPage showBack title="Request blood" reference="Request.html" />} />
      <Route path="requests/:id" element={<PlaceholderPage showBack title="Request details" reference="RequestStatus.html" />} />
      <Route path="profile/organization" element={<PlaceholderPage showBack title="Organization" reference="Organization.html" />} />
      <Route path="blood-banks" element={<PlaceholderPage showBack title="Blood banks" reference="BloodBanks.html" />} />

      <Route path="signup" element={<PlaceholderPage title="Sign up" reference="Signup.html" />} />
      <Route path="onboarding">
        <Route path="role" element={<PlaceholderPage showBack title="Choose role" reference="ChooseRole.html" />} />
        <Route path="donor" element={<PlaceholderPage showBack title="Donor profile" reference="DonorSetup.html" />} />
        <Route path="organization" element={<PlaceholderPage showBack title="Organization" reference="OrgSetup.html" />} />
        <Route path="organization/join" element={<PlaceholderPage showBack title="Join organization" reference="JoinOrgRequest.html" />} />
      </Route>

      <Route path="*" element={<PlaceholderPage showBack title="Page not found" />} />
    </Routes>
  )
}
