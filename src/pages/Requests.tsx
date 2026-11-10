import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { RequestCard } from '../components/requests/RequestCard'
import { Note } from '../components/ui/Note'
import { FilterChips } from '../components/ui/FilterChips'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { StatusTag } from '../components/ui/StatusTag'
import { IconChevronRight, IconDrop } from '../components/icons'
import { cn, timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { canDonate, isEligible } from '../lib/blood'
import { isActiveResponse } from '../stores/responseStore'
import type { BloodRequest } from '../types'

// The map library is big, so it loads only on this page.
const RequestMap = lazy(() => import('../components/requests/RequestMap').then((m) => ({ default: m.RequestMap })))

export default function Requests() {
  const [tab, setTab] = useState<'nearby' | 'mine'>('nearby')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [filter, setFilter] = useState<'all' | 'matches' | 'urgent' | 'near'>('all')
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const requests = useRequestStore((s) => s.requests)
  const fetchFeed = useRequestStore((s) => s.fetchFeed)
  const fetchMine = useRequestStore((s) => s.fetchMine)
  const feedStatus = useRequestStore((s) => s.feedStatus)
  const feedError = useRequestStore((s) => s.feedError)

  useEffect(() => {
    fetchFeed()
    fetchMine().catch(() => {})
  }, [fetchFeed, fetchMine])

  // Admins verify requests, they don't browse the open feed or respond to
  // requests — that's the donor/requester's job.
  if (user?.role === 'admin') return <Navigate to="/" replace />

  // The feed only ever shows open requests (donors are alerted while a
  // request is verified/responding — see docs/domain-rules.md).
  const feed = requests
    .filter(isOpen)
    .filter((r) => {
      if (filter === 'matches') return !!donor && canDonate(donor.bloodType, r.bloodType)
      if (filter === 'urgent') return r.urgency !== 'normal'
      if (filter === 'near') return r.distanceKm !== undefined && r.distanceKm <= 5
      return true
    })
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))

  const mine = requests.filter((r) => r.isMine).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const hasResponded = (r: (typeof feed)[number]) => !!r.myResponse && isActiveResponse(r.myResponse.status)
  const canRespond = (r: (typeof feed)[number]) =>
    !r.isMine &&
    !hasResponded(r) &&
    !!donor &&
    donor.availableToDonate &&
    isEligible(donor.lastDonation) &&
    canDonate(donor.bloodType, r.bloodType)

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-4 px-5 pt-5 pb-6 nav:max-w-none nav:gap-5 nav:rounded-[32px] nav:p-8 nav:glass">
      <div className="flex flex-wrap items-center justify-between gap-3 nav:pr-14">
        <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">Requests</h1>
        <div className="w-full nav:w-auto">
          <SegmentedControl
            aria-label="Nearby or your requests"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'nearby', label: 'Nearby' },
              { value: 'mine', label: mine.length ? `Mine · ${mine.length}` : 'Mine' },
            ]}
          />
        </div>
      </div>

      {tab === 'nearby' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterChips
              aria-label="Filter requests"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'matches', label: 'Matches me' },
                { value: 'urgent', label: 'Urgent' },
                { value: 'near', label: 'Within 5 km' },
              ]}
            />
            <span className="text-[13px] font-semibold text-soft">
              {feed.length} open request{feed.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="nav:hidden">
            <SegmentedControl
              aria-label="List or map view"
              value={view}
              onChange={setView}
              options={[
                { value: 'list', label: 'List' },
                { value: 'map', label: 'Map' },
              ]}
            />
          </div>

          <div className="nav:grid nav:grid-cols-[minmax(300px,1fr)_1.4fr] nav:items-start nav:gap-5">
            <div
              className={cn(
                view === 'map' ? 'hidden nav:flex' : 'flex',
                'rd-stagger flex-col gap-2.5 nav:max-h-[calc(100dvh-260px)] nav:-m-4 nav:overflow-y-auto nav:p-4',
              )}
            >
              {feedStatus === 'error' && <Note tone="bad">{feedError}</Note>}
              {feed.length ? (
                feed.map((r) => (
                  <RequestCard key={r.id} request={r} canRespond={canRespond(r)} responded={hasResponded(r)} />
                ))
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-3xl bg-background py-12 text-center">
                  <p className="text-sm font-bold">
                    {feedStatus === 'loading' || feedStatus === 'idle' ? 'Loading requests…' : 'No open requests'}
                  </p>
                  <p className="text-xs text-soft">When someone needs blood nearby, it will show up here.</p>
                </div>
              )}
            </div>

            <div className={view === 'list' ? 'hidden nav:sticky nav:top-6 nav:block' : 'block'}>
              <Suspense
                fallback={
                  <div className="h-[340px] rounded-[28px] bg-map nav:h-[calc(100dvh-260px)] nav:max-h-[720px] nav:min-h-[480px]" />
                }
              >
                <RequestMap requests={feed} />
              </Suspense>
            </div>
          </div>
        </>
      ) : (
        <MineList requests={mine} loading={feedStatus === 'loading' || feedStatus === 'idle'} />
      )}
    </main>
  )
}

// Your own requests, newest first. Empty state is the big "Need blood?" action.
function MineList({ requests, loading }: { requests: BloodRequest[]; loading: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <Link
        to="/requests/new"
        className="flex items-center gap-3.5 rounded-3xl bg-banner p-[18px] text-white transition hover:-translate-y-0.5"
      >
        <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-brand">
          <IconDrop size={22} />
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-base font-bold">{requests.length ? 'New request' : 'Need blood?'}</span>
          <span className="text-[13px] text-[#d9d2d0]">Post a request to nearby donors</span>
        </span>
        <IconChevronRight size={20} />
      </Link>

      {requests.length === 0 && (
        <p className="rounded-3xl bg-background px-5 py-10 text-center text-sm text-soft">
          {loading ? 'Loading your requests…' : "You haven't posted a request yet."}
        </p>
      )}

      {requests.map((r) => (
        <Link
          key={r.id}
          to={`/requests/${r.id}`}
          className="flex items-center gap-3 rounded-[22px] glass px-4 py-3.5  transition active:scale-[0.98]"
        >
          <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-brand-tint text-base font-extrabold text-brand">
            {r.bloodType}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-bold">{r.hospital}</div>
            <div className="mt-0.5 text-[13px] text-soft">
              {r.units} unit{r.units === 1 ? '' : 's'} · {timeAgo(r.createdAt)}
            </div>
          </div>
          <StatusTag status={r.status} />
          <IconChevronRight size={18} className="flex-none text-muted" />
        </Link>
      ))}
    </div>
  )
}
