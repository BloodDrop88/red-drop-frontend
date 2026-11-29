import { useEffect } from 'react'
import { Link } from '../lib/links'
import { RequestsPerDayChart } from '../components/charts/RequestsPerDayChart'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { IconBuilding } from '../components/icons'
import { StatCard } from '../components/ui/StatCard'
import { UrgencyBadge } from '../components/ui/UrgencyBadge'
import { useAuthStore } from '../stores/authStore'
import { useOrganizationStore } from '../stores/organizationStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { cn, timeAgo } from '../lib/format'
import type { BloodRequest } from '../types'

// docs/project.md golden rule: admins verify users and requests — they are
// not donors or requesters, so this is a deliberately different, narrower
// view from the donor/requester Home, not just a relabeled copy of it.
export default function AdminHome() {
  const user = useAuthStore((s) => s.user)
  const requests = useRequestStore((s) => s.requests)
  const fetchForAdmin = useRequestStore((s) => s.fetchForAdmin)

  const organizations = useOrganizationStore((s) => s.adminOrganizations)
  const fetchOrganizations = useOrganizationStore((s) => s.fetchForAdmin)
  const stats = useRequestStore((s) => s.adminStats)
  const fetchStats = useRequestStore((s) => s.fetchAdminStats)

  useEffect(() => {
    fetchForAdmin().catch(() => {})
    fetchForAdmin('pending').catch(() => {})
    fetchForAdmin(undefined, { stale: true }).catch(() => {})
    fetchOrganizations().catch(() => {})
    fetchStats().catch(() => {})
  }, [fetchForAdmin, fetchOrganizations, fetchStats])
  const pendingOrganizations = organizations.filter((o) => o.status === 'pending')
  const pending = requests.filter((r) => r.status === 'pending')
  // A donor is on the way but the requester never answered "Did you receive the blood?" (domain-rules.md).
  const needConfirmation = requests.filter((r) => r.stale && isOpen(r))

  const live = requests.filter(isOpen)
  const liveBy = (urgency: BloodRequest['urgency']) => live.filter((r) => r.urgency === urgency).length
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-5 pb-6 nav:max-w-none nav:rounded-[32px] nav:p-8 nav:shadow-[0_12px_32px_rgb(31_27_27/0.08)] nav:backdrop-blur-xl">
      <header className="flex items-start justify-between gap-4 nav:pr-14">
        <div className="flex flex-col gap-1.5">
          <span className="hidden text-[13px] font-semibold text-soft nav:block">{today}</span>
          <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">
            {greeting}, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-[13px] text-soft">
            You verify requests and organizations. Admins can't post or respond to requests.
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 nav:grid-cols-4">
        <StatCard
          to="/admin/requests"
          tone="brand"
          label="Requests to review"
          value={pending.length}
          note={pending.length ? 'From people outside a verified organization' : 'All caught up'}
          action={pending.length ? 'Review now' : undefined}
        />
        <StatCard
          to="/admin/requests"
          label="Need confirmation"
          value={needConfirmation.length}
          note={needConfirmation.length ? 'No answer for 24 hours' : 'Nothing waiting'}
        />
        <StatCard
          to="/admin/orgs"
          label="Organizations to verify"
          value={pendingOrganizations.length}
          note={
            stats?.joinRequestsToReview
              ? `${stats.joinRequestsToReview} join request${stats.joinRequestsToReview === 1 ? '' : 's'} need an admin`
              : pendingOrganizations.length
                ? 'New registrations'
                : 'Nothing to verify'
          }
        />
        <StatCard label="Donors alerted today" value={stats?.donorsAlertedToday} note="Across live requests" />
      </section>

      <div className="flex flex-col gap-4 nav:grid nav:grid-cols-[2fr_1fr] nav:items-stretch nav:gap-5">
        {stats ? <RequestsPerDayChart days={stats.requestsPerDay} /> : <div />}
        <section className="flex flex-col gap-3.5 rounded-3xl bg-background p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Live now</h2>
            <span className="rounded-full bg-green-tint px-2.5 py-1 text-xs font-bold text-green">{live.length} open</span>
          </div>
          <LiveRow dot="bg-brand" label="Critical" value={liveBy('critical')} />
          <LiveRow dot="bg-[#c77a12]" label="Urgent" value={liveBy('urgent')} />
          <LiveRow dot="bg-[#6b6463]" label="Normal" value={liveBy('normal')} />
          <Link to="/admin/requests" className="mt-auto text-sm font-bold text-brand">
            See all requests
          </Link>
        </section>
      </div>

      <div className="flex flex-col gap-6 nav:grid nav:grid-cols-2 nav:items-start nav:gap-6">
      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Blood requests to review</h2>
        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl glass py-12 text-center">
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
                className="flex items-center gap-3 rounded-3xl glass p-3.5"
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
          <div className="flex flex-col items-center gap-2 rounded-3xl glass py-12 text-center">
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
                className="flex items-center gap-3 rounded-3xl glass p-3.5"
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
        {pendingOrganizations.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl glass py-12 text-center">
            <p className="text-sm font-semibold">Nothing to verify</p>
            <p className="text-xs text-soft">New organization registrations show up here.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {pendingOrganizations.map((organization) => (
              <Link
                key={organization.id}
                to="/admin/orgs"
                className="flex items-center gap-3 rounded-3xl glass p-3.5"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
                  <IconBuilding size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{organization.name}</div>
                  <div className="mt-0.5 text-xs text-soft">Registered {timeAgo(organization.createdAt)}</div>
                </div>
                <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">
                  Pending
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
      </div>
    </main>
  )
}

function LiveRow({ dot, label, value }: { dot: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2.5 text-sm font-semibold">
      <span className={cn('size-2.5 rounded-full', dot)} />
      <span className="flex-1">{label}</span>
      <span className="font-extrabold">{value}</span>
    </div>
  )
}
