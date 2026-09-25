import { Outlet } from 'react-router-dom'
import { AppHeader } from './AppHeader'

// Wraps the primary screens (Home, Requests, Profile) with the shared header.
export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <Outlet />
    </div>
  )
}
