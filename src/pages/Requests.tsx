import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { RequestCard } from '../components/requests/RequestCard'
import { Note } from '../components/ui/Note'
import { FilterChips } from '../components/ui/FilterChips'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { canDonate, isEligible } from '../lib/blood'
import { isActiveResponse } from '../stores/responseStore'

// The map library is big, so it loads only on this page.
const RequestMap = lazy(() => import('../components/requests/RequestMap').then((m) => ({ default: m.RequestMap })))

export default function Requests() {
  const [view, setView] = useState<'list' | 'map'>('list')
  const [filter, setFilter] = useState<'all' | 'matches' | 'urgent' | 'near'>('all')
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const requests = useRequestStore((s) => s.requests)
  const fetchFeed = useRequestStore((s) => s.fetchFeed)
  const feedStatus = useRequestStore((s) => s.feedStatus)
  const feedError = useRequestStore((s) => s.feedError)

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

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

  const hasResponded = (r: (typeof feed)[number]) => !!r.myResponse && isActiveResponse(r.myResponse.status)
  const canRespond = (r: (typeof feed)[number]) =>
    !r.isMine &&
    !hasResponded(r) &&
    !!donor &&
    donor.availableToDonate &&
    isEligible(donor.lastDonation) &&
    canDonate(donor.bloodType, r.bloodType)

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-4 px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:gap-5 nav:pt-8 nav:pb-12">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Requests</h1>
        <Link to="/requests/new" className="inline-flex min-h-10 items-center rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white">
          New request
        </Link>
      </div>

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

      <div className="nav:grid nav:grid-cols-[1fr_1.1fr] nav:items-start nav:gap-6">
        <div className={view === 'map' ? 'hidden nav:flex nav:flex-col nav:gap-3' : 'flex flex-col gap-3'}>
          {feedStatus === 'error' && <Note tone="bad">{feedError}</Note>}
          {feed.length ? (
            feed.map((r) => (
              <RequestCard key={r.id} request={r} canRespond={canRespond(r)} responded={hasResponded(r)} />
            ))
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface py-12 text-center">
              <p className="text-sm font-semibold">
                {feedStatus === 'loading' || feedStatus === 'idle' ? 'Loading requests…' : 'No open requests'}
              </p>
              <p className="text-xs text-soft">When someone needs blood nearby, it will show up here.</p>
            </div>
          )}
        </div>

        <div className={view === 'list' ? 'hidden nav:block nav:sticky nav:top-[84px]' : 'block'}>
          <Suspense fallback={<div className="h-[340px] rounded-2xl border border-line bg-[#EFEAE4] nav:h-[calc(100dvh-200px)] nav:max-h-[720px] nav:min-h-[480px]" />}>
            <RequestMap requests={feed} />
          </Suspense>
        </div>
      </div>
    </main>
  )
}
