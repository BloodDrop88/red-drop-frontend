import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { ApiDonation, DonationFilter } from '../api/organizations'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { Note } from '../components/ui/Note'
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
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-7 pb-10 nav:max-w-[800px] nav:pt-8 nav:pb-12">
      <div>
        <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Donations</h1>
        <p className="mt-1 text-[13px] text-soft">
          Every donation your organization confirmed or turned away, from walk-ins and from requests.
        </p>
      </div>

      {error && <Note tone="bad">{error}</Note>}

      <div className="flex gap-2.5">
        <Metric value={donations?.summary.donated} label="Donations confirmed" />
        <Metric value={donations?.summary.walkIns} label="Walk-ins handled" />
        <Metric value={donations?.summary.notCounted} label="Not counted" />
      </div>

      <div role="group" aria-label="Filter donations" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-semibold',
              filter === f.value ? 'border-brand bg-brand-tint text-brand-dark' : 'border-line bg-surface text-ink',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {donations?.items.length === 0 && (
        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
          <p className="text-sm font-semibold">Nothing here yet</p>
          <p className="text-xs text-soft">Confirmed donations and walk-ins you handle show up in this list.</p>
        </div>
      )}

      {donations &&
        groupByDay(donations.items, now).map(([day, items]) => (
          <section key={day}>
            <h2 className="mb-2.5 text-[15px] font-semibold">{day}</h2>
            <div className="overflow-hidden rounded-2xl border border-line bg-surface">
              {items.map((item, index) => (
                <div key={item.id} className={cn('flex items-center gap-3 px-3.5 py-3', index < items.length - 1 && 'border-b border-line')}>
                  {item.donor.bloodType && (
                    <BloodTypeAvatar bloodType={item.donor.bloodType} tone={item.outcome === 'donated' ? 'brand' : 'neutral'} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{item.donor.name}</div>
                    <div className="mt-0.5 text-xs text-soft">
                      {item.requestId ? (
                        <Link to={`/requests/${item.requestId}`} className="font-medium text-brand">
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
                  <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold', OUTCOME[item.outcome].className)}>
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

function Metric({ value, label }: { value?: number; label: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-line bg-surface px-2 py-3.5 text-center">
      <div className="font-display text-xl font-bold">{value ?? '–'}</div>
      <div className="mt-0.5 text-[11px] text-soft">{label}</div>
    </div>
  )
}
