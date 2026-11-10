import { useEffect, useState, type ComponentType } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { cn } from '../../lib/format'
import { IconBell, IconBuilding, IconCalendar, IconClipboard, IconClose, IconHome, IconMenu, IconUser, IconUsers } from '../icons'
import { useAuthStore } from '../../stores/authStore'
import { useNotificationStore } from '../../stores/notificationStore'

const DONOR_NAV_ITEMS: { to: string; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { to: '/', label: 'Home', icon: IconHome },
  { to: '/requests', label: 'Requests', icon: IconClipboard },
  { to: '/blood-banks', label: 'Blood banks', icon: IconBuilding },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

// Admins don't browse the open feed or blood banks — those links would be
// dead ends (RequestNew/Requests redirect admins straight back to Home).
const ADMIN_NAV_ITEMS: { to: string; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { to: '/', label: 'Dashboard', icon: IconHome },
  { to: '/admin/requests', label: 'All requests', icon: IconClipboard },
  { to: '/admin/orgs', label: 'Organizations', icon: IconBuilding },
  { to: '/admin/users', label: 'Users', icon: IconUsers },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

// design-system.md's staff nav.
const STAFF_NAV_ITEMS: { to: string; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { to: '/', label: 'Home', icon: IconHome },
  { to: '/requests', label: 'Requests', icon: IconClipboard },
  { to: '/donations', label: 'Donations', icon: IconCalendar },
  { to: '/profile/organization', label: 'Organization', icon: IconBuilding },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2">
      {/* TODO: swap public/logo.svg for the real logo asset. */}
      <img src="/logo.svg" alt="Red Drop logo" className={small ? 'h-6 w-auto' : 'h-10 w-auto'} />
      <span className={cn('font-display font-bold whitespace-nowrap text-brand', small ? 'text-[15px]' : 'text-base')}>
        Red Drop
      </span>
    </Link>
  )
}

// Opens the notification list; the badge counts unread ones (kept current by the socket).
function BellLink() {
  const unread = useNotificationStore((s) => s.unreadCount)
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
  return (
    <NavLink
      to="/notifications"
      aria-label={label}
      className={({ isActive }) =>
        cn(
          'relative flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface',
          isActive ? 'text-brand' : 'text-ink',
        )
      }
    >
      <IconBell size={20} />
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </NavLink>
  )
}

export function AppHeader() {
  const [open, setOpen] = useState(false)
  const user = useAuthStore((s) => s.user)
  const membership = user?.memberships.find((m) => m.status === 'active')
  // design-system.md: "Persona pills next to the logo for hospital staff and admin views."
  const personaLabel = user?.role === 'admin' ? 'Admin' : membership ? membership.orgName : null
  const navItems = user?.role === 'admin' ? ADMIN_NAV_ITEMS : membership ? STAFF_NAV_ITEMS : DONOR_NAV_ITEMS

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-[480px] items-center justify-between px-5 py-3.5 nav:max-w-none nav:px-8">
          <div className="flex min-w-0 items-center gap-2.5 pr-2">
            <Logo />
            {personaLabel && (
              <span className="min-w-0 truncate rounded-full bg-neutral-tint px-2.5 py-1 text-[11px] font-semibold text-ink">
                {personaLabel}
              </span>
            )}
          </div>

          {/* ≥860px: links sit inline in the header. */}
          <nav className="hidden nav:flex" aria-label="Main">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'rounded-[10px] px-3.5 py-2 text-sm',
                    isActive ? 'font-semibold text-brand' : 'font-medium text-ink',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 nav:ml-2">
            <BellLink />
            <button
              type="button"
              aria-label="Menu"
              aria-expanded={open}
              aria-controls="nav-drawer"
              onClick={() => setOpen(true)}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink nav:hidden"
            >
              <IconMenu />
            </button>
          </div>
        </div>
      </header>

      {/* <860px: drawer slides in from the right over a dimmed backdrop. */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 transition-colors duration-250 nav:hidden',
          open ? 'pointer-events-auto bg-black/35' : 'pointer-events-none bg-black/0',
        )}
      />
      <div
        id="nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        className={cn(
          'fixed top-0 right-0 z-50 flex h-full w-[78%] max-w-[300px] flex-col bg-surface transition-transform duration-250 nav:hidden',
          open ? 'translate-x-0 shadow-[-2px_0_24px_rgba(0,0,0,0.15)]' : 'translate-x-full',
        )}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
          <Logo small />
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-tint text-ink"
          >
            <IconClose size={16} />
          </button>
        </div>
        <nav className="flex flex-col overflow-y-auto py-2" aria-label="Main">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex min-h-12 items-center gap-3 px-5 py-3.5 text-sm',
                  isActive ? 'font-semibold text-brand' : 'font-medium text-ink',
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  )
}
