import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { UrgencyBadge } from '../components/ui/UrgencyBadge'
import { useAuthStore } from '../stores/authStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { timeAgo } from '../lib/format'

// docs/project.md golden rule: admins verify users and requests — they are
// not donors or requesters, so this is a deliberately different, narrower
// view from the donor/requester Home, not just a relabeled copy of it.
export default function AdminHome() {
  const user = useAuthStore((s) => s.user)
  const requests = useRequestStore((s) => s.requests)
  const fetchForAdmin = useRequestStore((s) => s.fetchForAdmin)

  useEffect(() => {
    fetchForAdmin('pending').catch(() => {})
    fetchForAdmin(undefined, { stale: true }).catch(() => {})
  }, [fetchForAdmin])
  const pending = requests.filter((r) => r.status === 'pending')
  // A donor is on the way but the requester never answered "Did you receive the blood?" (domain-rules.md).
  const needConfirmation = requests.filter((r) => r.stale && isOpen(r))

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <div>
        <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Hi, {user?.name.split(' ')[0]}</h1>
        <p className="mt-1 text-[13px] text-soft">
          Verify requests and organizations. You can't post or respond to requests.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 nav:max-w-2xl">
        <div className="rounded-2xl border border-line bg-surface px-3 py-3.5 text-center">
          <div className="font-display text-xl font-bold">{pending.length}</div>
          <div className="mt-0.5 text-xs text-soft">Requests to review</div>
        </div>
        <div className="rounded-2xl border border-line bg-surface px-3 py-3.5 text-center">
          <div className="font-display text-xl font-bold">{needConfirmation.length}</div>
          <div className="mt-0.5 text-xs text-soft">Need confirmation</div>
        </div>
      </div>

      <div className="flex flex-col gap-6 nav:grid nav:grid-cols-2 nav:items-start nav:gap-6">
      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Blood requests to review</h2>
        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface py-12 text-center">
            <p className="text-sm font-semibold">Nothing to review</p>
            <p className="text-xs text-soft">
              New blood requests from people outside a verified organization show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {pending.map((r) => (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5"
              >
                <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{r.hospital}</div>
                  <div className="mt-0.5 text-xs text-soft">Posted {timeAgo(r.createdAt)}</div>
                </div>
                <UrgencyBadge urgency={r.urgency} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Need confirmation</h2>
        {needConfirmation.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface py-12 text-center">
            <p className="text-sm font-semibold">Nothing waiting</p>
            <p className="text-xs text-soft">
              Requests show up here when a donor is on the way but nobody answered "Did you receive the blood?" for 24 hours.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {needConfirmation.map((r) => (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5"
              >
                <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{r.hospital}</div>
                  <div className="mt-0.5 text-xs text-soft">
                    {r.respondingCount ?? 0} donor{r.respondingCount === 1 ? '' : 's'} waiting for an answer
                  </div>
                </div>
                <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">
                  No answer
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Organizations to verify</h2>
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface py-12 text-center">
          <p className="text-sm font-semibold">Nothing to verify</p>
          <p className="text-xs text-soft">New organization registrations show up here.</p>
        </div>
      </section>
      </div>
    </main>
  )
}
