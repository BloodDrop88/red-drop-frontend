import { useEffect, type ComponentType } from 'react'
import { Link, NavLink } from '../../lib/links'
import { cn } from '../../lib/format'
import { IconBell, IconBuilding, IconCalendar, IconClipboard, IconDrop, IconHome, IconPin, IconUser, IconUsers } from '../icons'
import { useAuthStore } from '../../stores/authStore'
import { useNotificationStore } from '../../stores/notificationStore'
import { useOrganizationStore } from '../../stores/organizationStore'

type NavItem = { to: string; label: string; icon: ComponentType<{ size?: number }> }

const DONOR_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: IconHome },
  { to: '/requests', label: 'Requests', icon: IconDrop },
  { to: '/blood-banks', label: 'Blood banks', icon: IconPin },
  { to: '/activity', label: 'History', icon: IconCalendar },
  { to: '/community', label: 'Community', icon: IconUsers },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

// Admins don't browse the open feed or blood banks — those links would be
// dead ends (RequestNew/Requests redirect admins straight back to Home).
const ADMIN_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: IconHome },
  { to: '/admin/requests', label: 'Requests', icon: IconClipboard },
  { to: '/admin/orgs', label: 'Orgs', icon: IconBuilding },
  { to: '/admin/users', label: 'Users', icon: IconUsers },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

// design-system.md's staff nav.
const STAFF_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: IconHome },
  { to: '/requests', label: 'Requests', icon: IconClipboard },
  { to: '/donations', label: 'Donations', icon: IconCalendar },
  { to: '/profile/organization', label: 'Organization', icon: IconBuilding },
  { to: '/profile', label: 'Profile', icon: IconUser },
]

function useNav() {
  const user = useAuthStore((s) => s.user)
  const membership = user?.memberships.find((m) => m.status === 'active')
  const isAdmin = user?.role === 'admin'
  return {
    isAdmin,
    // design-system.md: "Persona pills next to the logo for hospital staff and admin views."
    personaLabel: isAdmin ? 'Admin' : membership ? (membership.level === 'org_admin' ? 'Org admin' : 'Staff') : null,
    personaTitle: membership && !isAdmin ? membership.orgName : undefined,
    items: isAdmin ? ADMIN_NAV_ITEMS : membership ? STAFF_NAV_ITEMS : DONOR_NAV_ITEMS,
  }
}

// Opens the notification list; the badge counts unread ones (kept current by the socket).
export function BellLink() {
  const unread = useNotificationStore((s) => s.unreadCount)
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
  return (
    <NavLink
      to="/notifications"
      aria-label={label}
      className={({ isActive }) =>
        cn(
          'relative flex size-11 shrink-0 items-center justify-center rounded-full glass transition active:scale-95',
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

// ≥860px: vertical rail on the left. Red for the donor app, dark for admin so the two never look alike.
export function SideRail() {
  const { isAdmin, items, personaLabel, personaTitle } = useNav()
  const pendingOrgs = useOrganizationStore((s) => s.adminOrganizations.filter((o) => o.status === 'pending').length)
  const fetchOrgs = useOrganizationStore((s) => s.fetchForAdmin)
  useEffect(() => {
    if (isAdmin) fetchOrgs().catch(() => {})
  }, [isAdmin, fetchOrgs])
  return (
    <nav
      aria-label="Main"
      className={cn(
        '[view-transition-name:rail] sticky top-6 hidden h-[calc(100dvh-48px)] w-[104px] shrink-0 flex-col items-center gap-8 rounded-[32px] px-3 py-6 text-white backdrop-blur-xl nav:flex',
        isAdmin
          ? 'bg-rail/80 shadow-[0_16px_40px_rgb(31_27_27/0.25)]'
          : 'bg-brand/[.86] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18),0_16px_40px_rgb(184_50_63/0.25)]',
      )}
    >
      <Link
        to="/"
        aria-label="Red Drop home"
        title="Home"
        className="flex size-[68px] items-center justify-center rounded-3xl bg-white shadow-[0_0_0_4px_rgb(255_255_255/0.35)] transition hover:-rotate-6 hover:scale-105"
      >
        <img src="/mascot.png" alt="" className="h-[50px] w-14 object-contain" />
      </Link>
      {personaLabel && (
        <span title={personaTitle} className="-mt-5 max-w-full truncate rounded-full bg-brand-tint px-3 py-1 text-[11px] font-extrabold tracking-wide text-brand-dark uppercase">
          {personaLabel}
        </span>
      )}
      <div className="flex flex-col items-center gap-2.5">
        {items
          .filter((item) => item.to !== '/')
          .map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex h-[76px] w-20 flex-col items-center justify-center gap-1.5 rounded-[22px] text-xs font-semibold transition',
                  isActive ? 'bg-white text-brand' : 'text-[#ffe3e5] hover:bg-white/15',
                )
              }
            >
              <Icon size={22} />
              {label}
              {isAdmin && to === '/admin/orgs' && pendingOrgs > 0 && (
                <span
                  aria-label={`${pendingOrgs} to verify`}
                  className="absolute top-2 right-3 flex size-[18px] items-center justify-center rounded-full border-2 border-banner bg-[#ffd25e] text-[10px] font-extrabold text-[#1f1b1b]"
                >
                  {pendingOrgs}
                </span>
              )}
            </NavLink>
          ))}
      </div>
    </nav>
  )
}

// ≥860px: the bell always sits at the top right of the page, on every screen. Page headers leave
// room for it with `nav:pr-14`.
export function DesktopBell() {
  return (
    <div className="absolute top-8 right-8 z-20 hidden [view-transition-name:bell] nav:block">
      <BellLink />
    </div>
  )
}

// <860px: slim top bar with the logo and the bell.
export function TopBar() {
  const { personaLabel } = useNav()
  return (
    <header className="flex items-center justify-between px-5 pt-5 nav:hidden">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to="/" className="flex items-center gap-2.5 nav:hidden" aria-label="Red Drop home">
          <img src="/mascot.png" alt="" className="h-[38px] w-[42px] object-contain" />
          <span className="text-base font-extrabold text-brand">Red Drop</span>
        </Link>
        {personaLabel && (
          <span className="max-w-[40vw] truncate rounded-full bg-neutral-tint px-2.5 py-1 text-[11px] font-bold text-ink">
            {personaLabel}
          </span>
        )}
      </div>
      <BellLink />
    </header>
  )
}

// <860px: tab bar fixed to the bottom.
export function BottomBar() {
  const { items } = useNav()
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 glass [view-transition-name:bottom-bar] pb-[env(safe-area-inset-bottom)] nav:hidden"
    >
      <div className="mx-auto flex max-w-[480px] justify-around px-2 py-1.5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-12 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold transition',
                isActive ? 'text-brand' : 'text-soft',
              )
            }
          >
            <Icon size={21} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
