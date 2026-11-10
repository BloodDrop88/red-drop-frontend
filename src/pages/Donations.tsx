import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Link } from '../lib/links'
import type { ApiDonation, DonationFilter } from '../api/organizations'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { StatCard } from '../components/ui/StatCard'
import { cn, formatDate, formatTime } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useOrganizationStore } from '../stores/organizationStore'

const FILTERS: { value: DonationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'donated', label: 'Donated' },
  { value: 'notcounted', label: 'Not counted' },
  { value: 'walkin', label: 'Walk-ins' },
  { value: 'request', label: 'For requests' },
]

const OUTCOME: Record<ApiDonation['outcome'], { label: string; className: string }> = {
  donated: { label: 'Donated', className: 'bg-green-tint text-green' },
  ineligible: { label: 'Not eligible today', className: 'bg-neutral-tint text-soft' },
  noshow: { label: 'Did not come', className: 'bg-brand-tint text-brand-dark' },
}

// Today, Yesterday, then the date, keeping the newest-first order from the API.
function groupByDay(items: ApiDonation[], now: number) {
  const today = new Date(now).toDateString()
  const yesterday = new Date(now - 24 * 60 * 60 * 1000).toDateString()
  const groups = new Map<string, ApiDonation[]>()
  for (const item of items) {
    const date = new Date(item.handledAt)
    const day = date.toDateString()
    const label = day === today ? 'Today' : day === yesterday ? 'Yesterday' : formatDate(date)
    groups.set(label, [...(groups.get(label) ?? []), item])
  }
  return [...groups]
}

export default function Donations() {
  const user = useAuthStore((s) => s.user)
  const membership = user?.memberships.find((m) => m.status === 'active')
  const orgId = membership?.orgId
  const donations = useOrganizationStore((s) => s.donations)
  const watchDonations = useOrganizationStore((s) => s.watchDonations)
  const unwatchDonations = useOrganizationStore((s) => s.unwatchDonations)
  const [filter, setFilter] = useState<DonationFilter>('all')
  const [error, setError] = useState<string | null>(null)
  const [now] = useState(() => Date.now())

  useEffect(() => {
    if (!orgId) return
    watchDonations(orgId, filter).catch((err) => setError(err instanceof Error ? err.message : 'Could not load donations.'))
    return unwatchDonations
  }, [orgId, filter, watchDonations, unwatchDonations])

  if (!membership) return <Navigate to="/" replace />

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-5 pb-6 nav:max-w-none nav:gap-6 nav:rounded-[32px] nav:p-8 nav:glass">
      <header className="flex flex-col gap-1.5 nav:pr-14">
        <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">Donations</h1>
        <p className="text-[13px] text-soft">
          Every donation your organization confirmed or turned away, from walk-ins and from requests.
        </p>
      </header>

      {error && <Note tone="bad">{error}</Note>}

      <div className="grid grid-cols-3 gap-3">
        <StatCard tone="brand" value={donations?.summary.donated} label="Donations confirmed" />
        <StatCard value={donations?.summary.walkIns} label="Walk-ins handled" />
        <StatCard value={donations?.summary.notCounted} label="Not counted" />
      </div>

      <FilterChips aria-label="Filter donations" value={filter} onChange={setFilter} options={FILTERS} />

      {donations?.items.length === 0 && (
        <div className="tile flex flex-col items-center gap-1.5 rounded-3xl px-4 py-10 text-center">
          <p className="text-[15px] font-bold">Nothing here yet</p>
          <p className="text-[13px] text-soft">Confirmed donations and walk-ins you handle show up in this list.</p>
        </div>
      )}

      {donations &&
        groupByDay(donations.items, now).map(([day, items]) => (
          <section key={day} className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-brand nav:text-xl">{day}</h2>
            <div className="tile overflow-hidden rounded-3xl">
              {items.map((item, index) => (
                <div key={item.id} className={cn('flex items-center gap-3 px-4 py-3.5', index < items.length - 1 && 'border-b border-line')}>
                  {item.donor.bloodType && (
                    <BloodTypeAvatar bloodType={item.donor.bloodType} tone={item.outcome === 'donated' ? 'brand' : 'neutral'} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold">{item.donor.name}</div>
                    <div className="mt-0.5 text-xs text-soft">
                      {item.requestId ? (
                        <Link to={`/requests/${item.requestId}`} className="font-bold text-brand">
                          For a request
                        </Link>
                      ) : (
                        `Walk-in at ${item.bloodBankName ?? 'the desk'}`
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-soft">
                      {formatTime(item.handledAt)}, {item.handledBy ? `by ${item.handledBy}` : 'recorded automatically'}
                    </div>
                  </div>
                  <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold', OUTCOME[item.outcome].className)}>
                    {OUTCOME[item.outcome].label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
    </main>
  )
}
