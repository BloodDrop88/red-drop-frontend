import { Outlet } from 'react-router-dom'
import { BottomBar, DesktopBell, SideRail, TopBar } from './AppNav'

// Wraps the primary screens (Home, Requests, Profile): rail on desktop, tab bar on mobile.
export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col nav:flex-row nav:gap-6 nav:p-6">
      <SideRail />
      <div className="relative flex min-w-0 flex-1 flex-col pb-24 nav:pb-0">
        <TopBar />
        <DesktopBell />
        <Outlet />
      </div>
      <BottomBar />
    </div>
  )
}
