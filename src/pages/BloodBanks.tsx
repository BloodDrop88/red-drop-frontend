import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { listBloodBanks, type ApiBloodBank } from '../api/bloodBanks'
import { IconBuilding, IconClose, IconNav, IconSearch } from '../components/icons'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { isEligible, nextEligibleDate } from '../lib/blood'
import { cn, formatDate, formatDistance } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { useWalkInStore } from '../stores/walkInStore'

// The map library is big, so it loads only on this page.
const BankMap = lazy(() => import('../components/banks/BankMap').then((m) => ({ default: m.BankMap })))

const SEARCH_DELAY_MS = 300

export default function BloodBanks() {
  const [query, setQuery] = useState('')
  const [banks, setBanks] = useState<ApiBloodBank[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'open' | 'partner'>('all')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const myWalkIns = useWalkInStore((s) => s.mine)
  const fetchMine = useWalkInStore((s) => s.fetchMine)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (isAdmin) return
    let current = true
    const timer = setTimeout(() => {
      listBloodBanks(query.trim() || undefined)
        .then((list) => {
          if (!current) return
          setBanks(list)
          setError(null)
        })
        .catch((err) => {
          if (current) setError(err instanceof Error ? err.message : 'Could not load blood banks.')
        })
    }, SEARCH_DELAY_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query, isAdmin])

  useEffect(() => {
    if (!isAdmin) fetchMine().catch(() => {})
  }, [isAdmin, fetchMine])

  // Admins verify requests and organizations — walking in to donate isn't
  // their job either.
  if (isAdmin) return <Navigate to="/" replace />

  const shown = banks?.filter((b) => (filter === 'open' ? b.openNow === true : filter === 'partner' ? b.partner : true))

  const eligible = donor ? isEligible(donor.lastDonation) : false
  const canDonateHere = !!donor && eligible
  const underWay = myWalkIns.find((w) => w.status === 'going' || w.status === 'here')

  const selected = shown?.find((b) => b.id === selectedId)

  function actions(b: ApiBloodBank) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        {!b.partner ? (
          <span className="text-xs text-soft">Not on Red Drop, visits are not counted.</span>
        ) : canDonateHere ? (
          <Link
            to={`/walk-in/${b.id}`}
            className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-[13px] font-extrabold text-white shadow-[0_8px_18px_rgb(184_50_63/0.25)]"
          >
            Donate here
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="h-11 rounded-full bg-brand px-5 text-[13px] font-extrabold text-white opacity-40"
          >
            Donate here
          </button>
        )}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[13px] font-bold text-brand"
        >
          <IconNav size={14} />
          Directions
        </a>
      </div>
    )
  }

  function status(b: ApiBloodBank) {
    return (
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px]">
        {b.openNow !== null && (
          <>
            <span className={cn('size-1.5 shrink-0 rounded-full', b.openNow ? 'bg-green' : 'bg-muted')} />
            <span className={cn('font-bold', b.openNow ? 'text-green' : 'text-soft')}>{b.openNow ? 'Open now' : 'Closed'}</span>
            <span className="text-soft">·</span>
          </>
        )}
        <span className="text-soft">{b.hours}</span>
      </div>
    )
  }

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-4 px-5 pt-5 pb-6 nav:max-w-none nav:gap-5 nav:rounded-[32px] nav:p-8 nav:glass">
      <header className="flex flex-wrap items-end justify-between gap-4 nav:pr-14">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">Blood banks</h1>
          <p className="text-[13px] text-soft nav:max-w-md">
            Walk in to donate any time during opening hours. Banks on Red Drop confirm your donation so it counts.
          </p>
        </div>
        <label className="relative block w-full nav:w-72">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft">
            <IconSearch size={18} />
          </span>
          <span className="sr-only">Search blood banks</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or area"
            className="h-[46px] w-full rounded-full border border-transparent bg-background pr-4 pl-11 text-sm transition focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12 focus:outline-none"
          />
        </label>
      </header>

      {!donor && <Note tone="info">Set up a donor profile to donate at a blood bank.</Note>}
      {donor && !eligible && (
        <Note tone="warn">
          You can donate again on {formatDate(nextEligibleDate(donor.lastDonation)!)}. Walk-in donations open up
          then.
        </Note>
      )}
      {underWay && (
        <Link
          to={`/walk-in/${underWay.bloodBankId}`}
          className="rounded-2xl bg-green-tint px-4 py-3 text-[13px] font-bold text-green"
        >
          You have a walk-in under way at {underWay.bloodBankName}. Tap to continue.
        </Link>
      )}
      {error && <Note tone="bad">{error}</Note>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          aria-label="Filter blood banks"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'open', label: 'Open now' },
            { value: 'partner', label: 'On Red Drop' },
          ]}
        />
        {shown && (
          <span className="text-[13px] font-semibold text-soft">
            {shown.length} blood bank{shown.length === 1 ? '' : 's'} · sorted by distance
          </span>
        )}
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
            'rd-stagger flex-col gap-2.5 nav:max-h-[calc(100dvh-280px)] nav:-m-4 nav:overflow-y-auto nav:p-4',
          )}
        >
          {shown === undefined && !error && <p className="py-4 text-center text-sm text-soft">Loading blood banks…</p>}
          {shown?.length === 0 && <p className="py-4 text-center text-sm text-soft">No blood bank matches that search.</p>}
          {shown?.map((b) => (
            <article
              key={b.id}
              onClick={() => setSelectedId(b.id)}
              className={cn(
                'flex cursor-pointer gap-3.5 rounded-[22px] glass-sm p-4 transition',
                b.id === selectedId && 'ring-2 ring-brand',
              )}
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">
                <IconBuilding size={22} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[15px] font-bold">{b.name}</div>
                  {b.distanceKm !== null && <div className="shrink-0 text-[13px] font-bold">{formatDistance(b.distanceKm)}</div>}
                </div>
                {status(b)}
                <div className="text-xs text-soft">{b.address}</div>
                {b.partner && (
                  <span className="self-start rounded-md bg-green-tint px-2 py-0.5 text-[11px] font-bold text-green">On Red Drop</span>
                )}
                <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                  {actions(b)}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className={view === 'list' ? 'hidden nav:sticky nav:top-6 nav:block' : 'block'}>
          <Suspense fallback={<div className="h-[340px] rounded-[28px] bg-map nav:h-[calc(100dvh-280px)] nav:min-h-[480px]" />}>
            <BankMap
              banks={shown ?? []}
              selectedId={selectedId}
              onSelect={setSelectedId}
              overlay={
                selected && (
                  <div className="absolute inset-x-3 bottom-3 z-[1000] flex flex-col gap-3 rounded-[26px] glass p-[18px]  nav:inset-x-auto nav:right-4 nav:bottom-4 nav:w-[340px]">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-bold">{selected.name}</div>
                        <div className="mt-0.5 text-[13px] text-soft">
                          {selected.distanceKm !== null ? `${formatDistance(selected.distanceKm)} away · ` : ''}
                          {selected.address}
                        </div>
                        <div className="mt-1.5">{status(selected)}</div>
                      </div>
                      <button
                        type="button"
                        aria-label="Close"
                        onClick={() => setSelectedId(null)}
                        className="flex size-8 flex-none items-center justify-center rounded-full bg-neutral-tint text-soft"
                      >
                        <IconClose size={14} />
                      </button>
                    </div>
                    {actions(selected)}
                  </div>
                )
              }
            />
          </Suspense>
        </div>
      </div>
    </main>
  )
}
