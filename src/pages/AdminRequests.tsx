import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { Note } from '../components/ui/Note'
import { StatusTag } from '../components/ui/StatusTag'
import { cn, timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import type { BloodRequest } from '../types'

type Filter = 'all' | 'review' | 'open' | 'fulfilled' | 'closed'

const FILTERS: { value: Filter; label: string; matches: (r: BloodRequest) => boolean }[] = [
  { value: 'all', label: 'All', matches: () => true },
  { value: 'review', label: 'In review', matches: (r) => r.status === 'pending' },
  { value: 'open', label: 'Open', matches: isOpen },
  { value: 'fulfilled', label: 'Fulfilled', matches: (r) => r.status === 'fulfilled' },
  { value: 'closed', label: 'Closed', matches: (r) => ['cancelled', 'expired', 'rejected'].includes(r.status) },
]

export default function AdminRequests() {
  const user = useAuthStore((s) => s.user)
  const requests = useRequestStore((s) => s.requests)
  const fetchForAdmin = useRequestStore((s) => s.fetchForAdmin)
  const [filter, setFilter] = useState<Filter>('all')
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
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-7 pb-10 nav:max-w-[1100px] nav:pt-8 nav:pb-12">
      <h1 className="font-display text-[22px] font-semibold nav:text-2xl">All requests</h1>

      {error && <Note tone="bad">{error}</Note>}

      <div role="group" aria-label="Filter requests" className="flex flex-wrap gap-1.5">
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

      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-4 py-12 text-center">
          <p className="text-sm font-semibold">No requests here</p>
          <p className="text-xs text-soft">Nothing matches this filter yet.</p>
        </div>
      ) : (
        <div className="grid gap-2.5 nav:grid-cols-2">
          {shown.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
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
