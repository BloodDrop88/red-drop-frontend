import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { listBloodBanks, type ApiBloodBank } from '../api/bloodBanks'
import { IconBuilding, IconNav, IconSearch } from '../components/icons'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { isEligible, nextEligibleDate } from '../lib/blood'
import { cn, formatDate, formatDistance } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { useWalkInStore } from '../stores/walkInStore'

const SEARCH_DELAY_MS = 300

export default function BloodBanks() {
  const [query, setQuery] = useState('')
  const [banks, setBanks] = useState<ApiBloodBank[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'open' | 'partner'>('all')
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

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[18px] px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Blood banks</h1>
      <p className="-mt-2 text-[13px] text-soft">
        Walk in and donate any time during opening hours, no request needed. Banks on Red Drop confirm your
        donation so it counts.
      </p>

      {!donor && (
        <Note tone="info">Set up a donor profile to donate at a blood bank.</Note>
      )}
      {donor && !eligible && (
        <Note tone="warn">
          You can donate again on {formatDate(nextEligibleDate(donor.lastDonation)!)}. Walk-in donations open up
          then.
        </Note>
      )}
      {underWay && (
        <Link
          to={`/walk-in/${underWay.bloodBankId}`}
          className="rounded-2xl bg-green-tint px-3.5 py-3 text-[13px] font-medium text-green"
        >
          You have a walk-in under way at {underWay.bloodBankName}. Tap to continue.
        </Link>
      )}
      {error && <Note tone="bad">{error}</Note>}

      <label className="relative block nav:max-w-md">
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft">
          <IconSearch size={18} />
        </span>
        <span className="sr-only">Search blood banks</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search blood banks"
          className="w-full rounded-2xl border border-line bg-surface py-3.5 pr-3.5 pl-10.5 text-sm"
        />
      </label>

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

      <div className="flex flex-col gap-2.5 nav:grid nav:grid-cols-2 nav:items-start nav:gap-4">
        {shown === undefined && !error && <p className="py-4 text-center text-sm text-soft nav:col-span-2">Loading blood banks…</p>}
        {shown?.length === 0 && <p className="py-4 text-center text-sm text-soft nav:col-span-2">No blood bank matches that search.</p>}
        {shown?.map((b) => (
          <article key={b.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
              <IconBuilding size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold">{b.name}</div>
                {b.distanceKm !== null && <div className="shrink-0 text-xs text-soft">{formatDistance(b.distanceKm)}</div>}
              </div>
              <div className="mt-0.5 text-xs text-soft">{b.address}</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
                {b.openNow !== null && (
                  <>
                    <span className={cn('size-1.5 shrink-0 rounded-full', b.openNow ? 'bg-green' : 'bg-muted')} />
                    <span className={cn('font-semibold', b.openNow ? 'text-green' : 'text-soft')}>
                      {b.openNow ? 'Open now' : 'Closed'}
                    </span>
                    <span className="text-soft">·</span>
                  </>
                )}
                <span className="text-soft">{b.hours}</span>
                {b.partner && (
                  <span className="rounded-lg bg-green-tint px-1.5 py-0.5 text-[11px] font-semibold text-green">
                    On Red Drop
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                {!b.partner ? (
                  <span className="text-xs text-soft">Not on Red Drop, visits are not counted.</span>
                ) : canDonateHere ? (
                  <Link to={`/walk-in/${b.id}`} className="inline-flex min-h-11 items-center rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white">
                    Donate here
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="min-h-11 rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white opacity-40"
                  >
                    Donate here
                  </button>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[13px] font-semibold text-brand"
                >
                  <IconNav size={14} />
                  Directions
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
