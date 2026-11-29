import { useEffect, useState } from 'react'
import { Link } from '../lib/links'
import { markTile } from '../lib/transitions'
import { IconCalendar, IconChevronRight, IconDrop, IconPin, IconSearch, IconSend, IconUsers } from '../components/icons'
import { RequestListItem } from '../components/requests/RequestListItem'
import { Card } from '../components/ui/Card'
import { Note } from '../components/ui/Note'
import { Shortcut } from '../components/ui/Shortcut'
import { Toggle } from '../components/ui/Toggle'
import { LocationReminder } from '../components/donor/LocationReminder'
import { canDonate, isEligible, nextEligibleDate } from '../lib/blood'
import { cn, formatDate, formatDistance, timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import type { BloodRequest } from '../types'
import AdminHome from './AdminHome'
import OrgHome from './OrgHome'

const byDistance = (a: BloodRequest, b: BloodRequest) =>
  (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)

// A request of yours that hasn't ended yet (waiting for review, open, or getting responses).
const isActiveMine = (r: BloodRequest) =>
  r.isMine && (r.status === 'pending' || r.status === 'verified' || r.status === 'responding')

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

const units = (n: number) => `${n} unit${n === 1 ? '' : 's'}`

type TableFilter = 'all' | 'give' | 'critical'

export default function Home() {
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const setAvailable = useDonorStore((s) => s.setAvailable)
  const availabilityError = useDonorStore((s) => s.availabilityError)
  const requests = useRequestStore((s) => s.requests)
  const fetchFeed = useRequestStore((s) => s.fetchFeed)
  const fetchMine = useRequestStore((s) => s.fetchMine)
  const [notice, setNotice] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [tableFilter, setTableFilter] = useState<TableFilter>('all')

  useEffect(() => {
    fetchFeed()
    fetchMine().catch(() => {})
  }, [fetchFeed, fetchMine])

  // Admins verify users and requests — they aren't donors or requesters, so
  // they get a narrower view instead of the donor/requester Home.
  if (user?.role === 'admin') return <AdminHome />

  // frontend-guide.md: active membership -> organization layout takes
  // priority over the donor/requester Home, even if the user is also a
  // donor (their donor pieces still live on Profile).
  if (user?.memberships.some((m) => m.status === 'active')) return <OrgHome />

  const firstName = user?.name.split(' ')[0]
  const mine = requests.find(isActiveMine)
  const others = requests.filter((r) => isOpen(r) && !r.isMine).sort(byDistance)
  const pressing = others.filter((r) => r.urgency !== 'normal')
  // Same blood type as the donor goes first, then nearest.
  const urgent = [...pressing]
    .sort((a, b) => Number(b.bloodType === donor?.bloodType) - Number(a.bloodType === donor?.bloodType))
    .slice(0, 3)
  const more = others.filter((r) => !urgent.includes(r)).slice(0, 3)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  const query = search.trim().toLowerCase()
  const table = others
    .filter((r) => (tableFilter === 'give' ? !!donor && canDonate(donor.bloodType, r.bloodType) : tableFilter === 'critical' ? r.urgency === 'critical' : true))
    .filter((r) => !query || r.hospital.toLowerCase().includes(query) || r.bloodType.toLowerCase().includes(query))

  const eligible = donor ? isEligible(donor.lastDonation) : false
  const nextDate = donor && !eligible ? nextEligibleDate(donor.lastDonation) : null
  const needBlood = (
    <Link
      to="/requests/new"
      className="flex items-center gap-3.5 rounded-3xl bg-banner p-[18px] text-white transition hover:-translate-y-1"
    >
      <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-base font-bold">Need blood?</span>
        <span className="text-[13px] text-[#d9d2d0]">Post a request to nearby donors</span>
      </span>
      <IconChevronRight size={20} />
    </Link>
  )

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-5 pb-6 nav:grid nav:max-w-none nav:grid-cols-[minmax(260px,350px)_1fr] nav:items-start nav:gap-6 nav:px-0 nav:pt-0 nav:pb-0">
      {/* Left column: who you are and what you can do right now (below the main panel on mobile). */}
      <aside className="rd-stagger order-2 flex flex-col gap-4 nav:order-1">
        {donor && (
          <Card className="hidden flex-col items-center rounded-[28px] px-6 pt-7 pb-6 nav:flex">
            <div className="flex size-[84px] items-center justify-center rounded-full border-[3px] border-brand-tint bg-brand-tint text-3xl font-extrabold text-brand">
              {firstName?.[0]?.toUpperCase()}
            </div>
            <h2 className="mt-3.5 text-lg font-extrabold">{firstName}</h2>
            <span className="mt-0.5 text-[13px] text-soft">{donor.location}</span>
            <div className="mt-5 grid w-full grid-cols-2 gap-x-3 gap-y-[18px] text-center">
              <Stat label="Blood type" value={donor.bloodType} big accent />
              <Stat label="Donations" value={String(donor.donations)} big />
              <Stat label="Last donation" value={donor.lastDonation ? timeAgo(donor.lastDonation) : 'None yet'} />
              <Stat
                label="Can donate"
                value={eligible ? 'Today' : nextDate ? formatDate(nextDate) : '—'}
                tone={eligible ? 'good' : 'warn'}
              />
            </div>
          </Card>
        )}

        {donor && (
          <Card className="flex items-center gap-3.5 rounded-3xl px-5 py-[18px]">
            <div className="flex-1">
              <div className="text-[15px] font-bold">Available to donate</div>
              <div className="mt-0.5 text-[13px] leading-snug text-soft">
                {donor.availableToDonate ? 'Compatible requests can find you' : 'Hidden from nearby requests'}
              </div>
            </div>
            <Toggle checked={donor.availableToDonate} onChange={setAvailable} label="Available to donate" />
          </Card>
        )}
        {availabilityError && <Note tone="warn">{availabilityError}</Note>}
        <LocationReminder />

        <Card className="flex items-center gap-3.5 rounded-3xl px-5 py-[18px]">
          <div className="flex size-11 flex-none items-center justify-center rounded-[14px] bg-blue-tint text-blue">
            <IconSend size={20} />
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-bold">Telegram alerts</div>
            <div className="mt-0.5 text-[13px] leading-snug text-soft">
              {user?.telegram?.linked ? 'On · you get alerts' : 'Off · get critical alerts'}
            </div>
          </div>
          {!user?.telegram?.linked && (
            <Link to="/profile" className="flex h-10 items-center rounded-full bg-ink px-4 text-[13px] font-bold text-surface">
              Connect
            </Link>
          )}
        </Card>

        <div className="hidden nav:block">{needBlood}</div>

        {donor && donor.donations === 0 && (
          <div className="flex items-center gap-3.5 rounded-3xl bg-brand-tint px-5 py-[18px]">
            <IconDrop size={34} className="flex-none fill-brand text-brand" />
            <div>
              <div className="text-sm font-bold text-brand-deep">Your first donation is waiting</div>
              <div className="mt-0.5 text-[13px] text-brand-deep">One donation can help up to 3 people.</div>
            </div>
          </div>
        )}
      </aside>

      <div className="rd-stagger order-1 flex min-w-0 flex-col gap-6 nav:order-2 nav:gap-8 nav:rounded-[32px] nav:p-8 nav:glass">
        <header className="flex items-start justify-between gap-4 nav:pr-14">
          <div className="flex flex-col gap-1.5">
            <span className="hidden text-[13px] font-semibold text-soft nav:block">{today}</span>
            <h1 className="text-[22px] font-extrabold tracking-tight nav:text-[30px]">
              {greeting()}, {firstName}
            </h1>
            {donor && (
              <span className="text-[13px] text-soft nav:hidden">
                {donor.bloodType} · {donor.location}
              </span>
            )}
          </div>
          <div className="hidden items-center gap-2.5 nav:flex">
            <label className="relative flex items-center">
              <span className="sr-only">Search requests and blood banks</span>
              <span className="pointer-events-none absolute left-3.5 text-soft">
                <IconSearch size={18} />
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hospitals, blood banks"
                className="h-[46px] w-[260px] max-w-full rounded-full border border-line bg-background pr-4 pl-[42px] text-sm transition focus:border-brand focus:ring-4 focus:ring-brand/12 focus:outline-none"
              />
            </label>
          </div>
        </header>

        {notice && <Note tone="info">{notice}</Note>}

        {mine && <MyRequestBanner request={mine} />}

        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-brand nav:text-xl">Urgent near you</h2>
            <Link to="/requests" className="text-sm font-bold text-brand">
              See all
            </Link>
          </div>
          {urgent.length > 0 ? (
            <div className="-mx-5 flex snap-x gap-3.5 overflow-x-auto px-5 pb-2 nav:mx-0 nav:grid nav:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] nav:overflow-visible nav:px-0 nav:pb-0">
              {urgent.map((r, i) => (
                <UrgentCard key={r.id} request={r} featured={i === 0 && r.urgency === 'critical'} />
              ))}
            </div>
          ) : (
            <p className="rounded-3xl bg-background px-5 py-6 text-center text-sm text-soft">
              No urgent requests near you right now.
            </p>
          )}
        </section>

        {/* Phone: the action, shortcuts and a short list. Desktop gets these in the left column and the table below. */}
        <div className="nav:hidden">{needBlood}</div>

        <section className="grid grid-cols-3 gap-2.5 nav:hidden">
          <Shortcut to="/blood-banks" icon={IconPin}>
            Blood banks
          </Shortcut>
          <Shortcut to="/activity" icon={IconCalendar}>
            History
          </Shortcut>
          <Shortcut icon={IconUsers} onClick={() => setNotice('Community is planned for a later release.')}>
            Community
          </Shortcut>
        </section>

        {more.length > 0 && (
          <section className="nav:hidden">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-soft">More requests</h2>
              <Link to="/requests" className="text-sm font-bold text-brand">
                See all
              </Link>
            </div>
            <div className="flex flex-col gap-2.5">
              {more.map((r) => (
                <RequestListItem key={r.id} request={r} />
              ))}
            </div>
          </section>
        )}

        <section className="hidden flex-col gap-4 nav:flex">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-brand">All requests</h2>
            <div role="group" aria-label="Filter requests" className="flex gap-2">
              {(
                [
                  ['all', 'All'],
                  ['give', 'I can give'],
                  ['critical', 'Critical'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tableFilter === value}
                  onClick={() => setTableFilter(value)}
                  className={cn(
                    'h-10 rounded-full px-4 text-[13px] font-bold transition active:scale-[0.97]',
                    tableFilter === value ? 'bg-brand text-white' : 'bg-brand-tint text-brand',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-background p-2">
            <div className="grid grid-cols-[64px_minmax(0,2fr)_1fr_1.2fr_1fr_96px] items-center gap-3 px-4 py-3 text-[13px] font-semibold text-soft">
              <span>Type</span>
              <span>Hospital</span>
              <span>Units</span>
              <span>Posted</span>
              <span>Urgency</span>
              <span />
            </div>
            <div className="flex flex-col gap-2">
              {table.length === 0 && (
                <p className="rounded-2xl glass px-4 py-8 text-center text-sm text-soft">No requests match.</p>
              )}
              {table.map((r) => (
                <div
                  key={r.id}
                  data-row
                  className="grid grid-cols-[64px_minmax(0,2fr)_1fr_1.2fr_1fr_96px] items-center gap-3 rounded-[20px] glass px-4 py-3 "
                >
                  <span data-tile className="flex size-11 items-center justify-center rounded-[14px] bg-brand-tint text-sm font-extrabold text-brand">
                    {r.bloodType}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-bold">{r.hospital}</div>
                    <div className="text-[13px] text-soft">
                      {formatDistance(r.distanceKm) ? `${formatDistance(r.distanceKm)} away` : 'Distance unknown'}
                    </div>
                  </div>
                  <span className="text-[15px] font-semibold">{units(r.units)}</span>
                  <span className="text-[15px] font-semibold">{timeAgo(r.createdAt)}</span>
                  <UrgencyPill urgency={r.urgency} />
                  <Link
                    to={`/requests/${r.id}`}
                    onClick={markTile}
                    className="flex h-11 items-center justify-center rounded-full bg-brand-tint text-sm font-bold text-brand transition active:scale-[0.97]"
                  >
                    View
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function UrgencyPill({ urgency }: { urgency: BloodRequest['urgency'] }) {
  if (urgency === 'normal') return <span className="text-[11px] font-extrabold tracking-wide text-label uppercase">Normal</span>
  return (
    <span
      className={cn(
        'flex h-[26px] w-fit items-center rounded-full px-3 text-[11px] font-extrabold tracking-wide uppercase',
        urgency === 'critical' ? 'bg-brand-tint text-brand' : 'bg-warning-tint text-warning',
      )}
    >
      {urgency}
    </span>
  )
}

function Stat({
  label,
  value,
  big,
  accent,
  tone,
}: {
  label: string
  value: string
  big?: boolean
  accent?: boolean
  tone?: 'good' | 'warn'
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-soft">{label}</span>
      <span
        className={cn(
          'font-extrabold',
          big ? 'text-lg' : 'text-[15px]',
          accent && 'text-brand',
          tone === 'good' && 'text-green',
          tone === 'warn' && 'text-warning',
        )}
      >
        {value}
      </span>
    </div>
  )
}

// Your own request, dark so it stands apart from the urgent ones you could answer.
function MyRequestBanner({ request }: { request: BloodRequest }) {
  const confirmed = request.unitsConfirmed ?? 0
  const label = request.status === 'pending' ? 'Waiting for review' : `${confirmed} of ${request.units} donors confirmed`
  return (
    <Link
      to={`/requests/${request.id}`}
      onClick={markTile}
      className="flex flex-wrap items-center gap-x-6 gap-y-5 rounded-3xl bg-banner px-5 py-5 text-white transition hover:-translate-y-1 nav:px-6"
    >
      <span data-tile className="flex size-14 flex-none items-center justify-center rounded-[18px] bg-brand text-xl font-extrabold">
        {request.bloodType}
      </span>
      <div className="flex min-w-[200px] flex-1 flex-col gap-[3px]">
        <span className="text-xs font-extrabold tracking-[0.6px] text-[#d9d2d0] uppercase">
          Your request · {request.urgency}
        </span>
        <span className="text-[17px] font-bold">
          {request.hospital} · {units(request.units)}
        </span>
        <span className="text-[13px] text-[#d9d2d0]">Posted {timeAgo(request.createdAt)}</span>
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-2">
        <div className="flex gap-1">
          {Array.from({ length: Math.min(request.units, 8) }, (_, i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-sm', i < confirmed ? 'bg-[#ffd25e]' : 'bg-white/20')} />
          ))}
        </div>
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="size-2 rounded-full bg-[#9be3b6]" />
          {label}
        </span>
      </div>
      <span className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#1f1b1b]">
        View status
        <IconChevronRight size={16} strokeWidth={2.2} />
      </span>
    </Link>
  )
}

function UrgentCard({ request, featured }: { request: BloodRequest; featured: boolean }) {
  const distance = formatDistance(request.distanceKm)
  const confirmed = request.unitsConfirmed
  return (
    <Link
      to={`/requests/${request.id}`}
      onClick={markTile}
      className={cn(
        'relative flex w-[236px] flex-none snap-start flex-col gap-1 overflow-hidden rounded-[26px] p-[18px] transition hover:-translate-y-1 nav:w-auto nav:rounded-3xl nav:p-5',
        featured ? 'bg-brand text-white shadow-[0_16px_32px_rgb(184_50_63/0.24)]' : 'glass text-ink',
      )}
    >
      <IconDrop
        size={150}
        strokeWidth={1}
        className={cn('absolute top-5 -right-9 opacity-[0.14]', featured ? 'text-white' : 'text-brand')}
      />
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'flex h-[26px] items-center rounded-full px-3 text-[11px] font-extrabold tracking-[0.6px] uppercase',
            featured ? 'bg-white text-brand' : request.urgency === 'critical' ? 'bg-banner text-white' : 'bg-warning-tint text-warning',
          )}
        >
          {request.urgency}
        </span>
        {distance && <span className={cn('text-[13px] font-semibold', featured ? 'text-[#ffe3e5]' : 'text-soft')}>{distance}</span>}
      </div>
      <span data-tile className={cn('mt-3.5 w-fit text-[40px] leading-none font-extrabold', !featured && 'text-brand')}>
        {request.bloodType}
      </span>
      <span className="mt-2 text-[15px] font-bold">{request.hospital}</span>
      <span className={cn('text-[13px]', featured ? 'text-[#ffe3e5]' : 'text-soft')}>
        Posted {timeAgo(request.createdAt)}
        {confirmed !== undefined ? ` · ${confirmed} of ${request.units} pledged` : ` · ${units(request.units)}`}
      </span>
    </Link>
  )
}
