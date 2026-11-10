import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { StatusTag } from '../components/ui/StatusTag'
import { timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import type { BloodRequest } from '../types'

type Filter = 'review' | 'process' | 'confirm' | 'closed'

// The same four stages as the dashboard: waiting for an admin, live, waiting on the requester, finished.
const FILTERS: { value: Filter; label: string; matches: (r: BloodRequest) => boolean }[] = [
  { value: 'review', label: 'To review', matches: (r) => r.status === 'pending' },
  { value: 'process', label: 'In process', matches: (r) => isOpen(r) && !r.stale },
  { value: 'confirm', label: 'Need confirmation', matches: (r) => isOpen(r) && !!r.stale },
  {
    value: 'closed',
    label: 'Closed',
    matches: (r) => ['fulfilled', 'cancelled', 'expired', 'rejected'].includes(r.status),
  },
]

export default function AdminRequests() {
  const user = useAuthStore((s) => s.user)
  const requests = useRequestStore((s) => s.requests)
  const fetchForAdmin = useRequestStore((s) => s.fetchForAdmin)
  const [filter, setFilter] = useState<Filter>('review')
  const [error, setError] = useState<string | null>(null)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return
    fetchForAdmin().catch((err) => setError(err instanceof Error ? err.message : 'Could not load requests.'))
  }, [isAdmin, fetchForAdmin])

  if (!isAdmin) return <Navigate to="/" replace />

  const matches = FILTERS.find((f) => f.value === filter)!.matches
  const shown = requests.filter(matches).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-5 pb-6 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <h1 className="text-[22px] font-extrabold tracking-tight nav:pr-14 nav:text-3xl">All requests</h1>

      {error && <Note tone="bad">{error}</Note>}

      <FilterChips
        aria-label="Filter requests"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((f) => ({ value: f.value, label: `${f.label} · ${requests.filter(f.matches).length}` }))}
      />

      {shown.length === 0 ? (
        <div className="glass flex flex-col items-center gap-1.5 rounded-3xl px-4 py-12 text-center">
          <p className="text-sm font-semibold">All caught up</p>
          <p className="text-xs text-soft">Nothing left in this list.</p>
        </div>
      ) : (
        <div className="grid gap-2.5 nav:grid-cols-2">
          {shown.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`} className="glass flex items-center gap-3 rounded-3xl p-3.5">
              <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{r.hospital}</div>
                <div className="mt-0.5 text-xs text-soft">Posted by {r.ownerName}</div>
                <div className="mt-0.5 text-xs text-soft">
                  {timeAgo(r.createdAt)}
                  {r.respondingCount ? `, ${r.respondingCount} responded` : ''}
                </div>
              </div>
              <StatusTag status={r.status} />
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
