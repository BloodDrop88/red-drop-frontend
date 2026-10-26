import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { IconBuilding, IconNav, IconSearch } from '../components/icons'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { mockBloodBanks } from '../mocks/data'
import { isEligible, nextEligibleDate } from '../lib/blood'
import { cn, formatDate } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'

export default function BloodBanks() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'open' | 'partner'>('all')
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)

  // Admins verify requests and organizations — walking in to donate isn't
  // their job either.
  if (user?.role === 'admin') return <Navigate to="/" replace />

  const q = query.trim().toLowerCase()
  const banks = mockBloodBanks
    .filter((b) => `${b.name} ${b.address}`.toLowerCase().includes(q))
    .filter((b) => (filter === 'open' ? b.openNow : filter === 'partner' ? b.partner : true))
    .sort((a, b) => a.distanceKm - b.distanceKm)

  const eligible = donor ? isEligible(donor.lastDonation) : false
  const canDonateHere = !!donor && eligible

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
        {banks.length === 0 ? (
          <p className="py-4 text-center text-sm text-soft nav:col-span-2">No blood bank matches that search.</p>
        ) : (
          banks.map((b) => (
            <article key={b.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
                <IconBuilding size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold">{b.name}</div>
                  <div className="shrink-0 text-xs text-soft">{b.distanceKm.toFixed(1)} km</div>
                </div>
                <div className="mt-0.5 text-xs text-soft">{b.address}</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <span className={cn('size-1.5 shrink-0 rounded-full', b.openNow ? 'bg-green' : 'bg-muted')} />
                  <span className={cn('font-semibold', b.openNow ? 'text-green' : 'text-soft')}>
                    {b.openNow ? 'Open now' : 'Closed'}
                  </span>
                  <span className="text-soft">· {b.hoursLabel}</span>
                  {b.partner && (
                    <span className="ml-1 rounded-lg bg-green-tint px-1.5 py-0.5 text-[11px] font-semibold text-green">
                      On Red Drop
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  {b.partner ? (
                    <button
                      type="button"
                      disabled={!canDonateHere}
                      title={canDonateHere ? undefined : 'Not implemented in this build'}
                      className="min-h-11 rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-40"
                    >
                      Donate here
                    </button>
                  ) : (
                    <span className="text-xs text-soft">Not on Red Drop, visits are not counted.</span>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${b.address}`)}`}
                    target="_blank"
                    rel="noopener"
                    className="flex items-center gap-1 text-[13px] font-semibold text-brand"
                  >
                    <IconNav size={14} />
                    Directions
                  </a>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  )
}
