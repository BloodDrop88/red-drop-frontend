import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  IconBell,
  IconCalendar,
  IconChevronRight,
  IconDrop,
  IconPin,
  IconUsers,
} from '../components/icons'
import { RequestListItem } from '../components/requests/RequestListItem'
import { Card } from '../components/ui/Card'
import { Note } from '../components/ui/Note'
import { Toggle } from '../components/ui/Toggle'
import { formatDistance, timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import type { BloodRequest, BloodType } from '../types'
import AdminHome from './AdminHome'
import OrgHome from './OrgHome'

const byDistance = (a: BloodRequest, b: BloodRequest) =>
  (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)

// Hero shows the nearest open urgent/critical request, preferring the
// donor's own blood type when they have a donor profile.
function pickHeroRequest(requests: BloodRequest[], bloodType?: BloodType) {
  const pressing = requests.filter((r) => r.urgency !== 'normal' && isOpen(r)).sort(byDistance)
  return pressing.find((r) => r.bloodType === bloodType) ?? pressing[0]
}

export default function Home() {
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const setAvailable = useDonorStore((s) => s.setAvailable)
  const availabilityError = useDonorStore((s) => s.availabilityError)
  const requests = useRequestStore((s) => s.requests)
  const fetchFeed = useRequestStore((s) => s.fetchFeed)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  // Admins verify users and requests — they aren't donors or requesters, so
  // they get a narrower view instead of the donor/requester Home.
  if (user?.role === 'admin') return <AdminHome />

  // frontend-guide.md: active membership -> organization layout takes
  // priority over the donor/requester Home, even if the user is also a
  // donor (their donor pieces still live on Profile).
  if (user?.memberships.some((m) => m.status === 'active')) return <OrgHome />

  const firstName = user?.name.split(' ')[0]
  const hero = pickHeroRequest(requests, donor?.bloodType)
  const nearby = requests.filter(isOpen).sort(byDistance).slice(0, 2)

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[26px] px-5 pt-7 pb-10 nav:grid nav:max-w-[1100px] nav:grid-cols-[1.6fr_1fr] nav:items-start nav:gap-7 nav:pt-8 nav:pb-12">
      <div className="flex flex-col gap-[26px] nav:gap-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Hi, {firstName}</h1>
            {donor && (
              <div className="mt-1 text-[13px] text-soft">
                {donor.bloodType} · {donor.location}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => setNotice('Urgent alerts arrive on Telegram. You can connect it from your profile.')}
            className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
          >
            <IconBell size={20} />
          </button>
        </div>

        {notice && <Note tone="info">{notice}</Note>}

        {donor && (
          <Card className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                <IconDrop size={18} />
              </span>
              <div>
                <div className="text-sm font-semibold">Available to donate</div>
                <div className="mt-0.5 text-xs text-soft">Visible to nearby requests</div>
              </div>
            </div>
            <Toggle checked={donor.availableToDonate} onChange={setAvailable} label="Available to donate" />
          </Card>
        )}
        {availabilityError && <Note tone="warn">{availabilityError}</Note>}

        {hero && (
          <Link
            to={`/requests/${hero.id}`}
            className="flex flex-col gap-2.5 rounded-[20px] bg-brand p-[22px] text-white nav:px-7 nav:py-[26px]"
          >
            <span className="self-start rounded-full bg-white/18 px-2.5 py-[5px] text-[11px] font-semibold tracking-[0.02em] uppercase">
              {hero.urgency} · {hero.bloodType} needed
            </span>
            <div className="font-display text-xl leading-[1.3] font-semibold nav:text-[22px]">
              Blood needed {hero.distanceKm !== undefined ? `${formatDistance(hero.distanceKm)} away` : 'nearby'}
            </div>
            <div className="text-[13px] text-white/85">
              {hero.hospital} · posted {timeAgo(hero.createdAt)}
            </div>
            <span className="mt-1 inline-flex items-center gap-1.5 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand">
              View request
              <IconChevronRight size={16} strokeWidth={2.5} />
            </span>
          </Link>
        )}

        <section>
          <h2 className="mb-3 text-[15px] font-semibold">Quick actions</h2>
          {/* Grid below 860px so 4 tiles share the row equally instead of
              assuming a fixed pixel width that overflows at 360px. */}
          <div className="grid grid-cols-4 gap-1.5 nav:flex nav:justify-start nav:gap-3">
            <QuickAction to="/requests/new" icon={IconDrop}>Request blood</QuickAction>
            <QuickAction to="/blood-banks" icon={IconPin}>Blood bank</QuickAction>
            <QuickAction to="/activity?tab=responses" icon={IconCalendar}>History</QuickAction>
            <QuickAction icon={IconUsers} onClick={() => setNotice('Community is planned for a later release.')}>
              Community
            </QuickAction>
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-[26px] nav:gap-6">
        <section className="nav:rounded-2xl nav:border nav:border-line nav:bg-surface nav:p-[18px]">
          <div className="mb-3 flex items-center justify-between nav:mb-3.5">
            <h2 className="text-[15px] font-semibold">Nearby requests</h2>
            <Link to="/requests" className="text-[13px] font-semibold text-brand">
              See all
            </Link>
          </div>
          <div className="flex flex-col gap-2.5">
            {nearby.map((r) => (
              <RequestListItem key={r.id} request={r} className="bg-surface nav:bg-background" />
            ))}
          </div>
        </section>

        {donor && (
          <Card className="hidden flex-col gap-3 p-[18px] nav:flex">
            <h2 className="text-[15px] font-semibold">Your impact</h2>
            <div className="flex gap-2.5">
              <ImpactStat value={donor.donations} label="Donations" />
              <ImpactStat value={donor.livesImpacted} label="Lives impacted" />
            </div>
          </Card>
        )}
      </div>
    </main>
  )
}

function QuickAction({
  to,
  icon: Icon,
  onClick,
  children,
}: {
  to?: string
  onClick?: () => void
  icon: ComponentType<{ className?: string }>
  children: ReactNode
}) {
  const content = (
    <>
      <span className="flex size-[52px] items-center justify-center rounded-2xl border border-line bg-surface text-brand nav:size-14">
        <Icon className="size-[22px] nav:size-6" />
      </span>
      <span className="text-center text-[11px] font-medium nav:text-xs">{children}</span>
    </>
  )
  // w-full fills its grid cell on mobile; nav:w-24 takes back a fixed width
  // once the layout switches to a plain flex row at the nav: breakpoint.
  const className = 'flex w-full flex-col items-center gap-1.5 text-ink nav:w-24'

  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  )
}

function ImpactStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex-1 rounded-xl bg-background px-1.5 py-3 text-center">
      <div className="font-display text-[17px] font-bold">{value}</div>
      <div className="mt-[3px] text-[11px] text-soft">{label}</div>
    </div>
  )
}
