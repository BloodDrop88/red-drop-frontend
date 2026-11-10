import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import { tokenStorage } from './api/client'
import { connectRealtime, disconnectRealtime } from './realtime/socket'
import { useNotificationStore } from './stores/notificationStore'
import { watchSystemTheme } from './stores/themeStore'

export default function App() {
  const authStatus = useAuthStore((s) => s.status)

  useEffect(watchSystemTheme, [])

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

  return <Outlet />
}