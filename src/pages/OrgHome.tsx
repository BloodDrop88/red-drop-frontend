import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { IconBuilding, IconClipboard, IconDrop, IconUsers } from '../components/icons'
import { Note } from '../components/ui/Note'
import { timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { useOrganizationStore } from '../stores/organizationStore'
import { useResponseStore } from '../stores/responseStore'
import { useWalkInStore } from '../stores/walkInStore'
import type { WalkInOutcome } from '../api/bloodBanks'

// screens.md § Hospital staff Home: walk-ins at the desk, donors on the way,
// their org's open requests. A different layout from the donor Home, not a
// relabeled copy of it — staff view incoming activity, they don't browse or
// respond to the public feed here.
export default function OrgHome() {
  const user = useAuthStore((s) => s.user)
  const membership = user?.memberships.find((m) => m.status === 'active')
  const requests = useRequestStore((s) => s.requests)
  const fetchMine = useRequestStore((s) => s.fetchMine)
  const responses = useResponseStore((s) => s.responses)
  const confirm = useResponseStore((s) => s.confirm)
  const notYet = useResponseStore((s) => s.notYet)
  const [notYetIds, setNotYetIds] = useState<string[]>([])
  const fetchForRequest = useResponseStore((s) => s.fetchForRequest)
  const waitingWalkIns = useWalkInStore((s) => s.desk)
  const fetchDesk = useWalkInStore((s) => s.fetchDesk)
  const resolveWalkIn = useWalkInStore((s) => s.resolve)
  const [walkInError, setWalkInError] = useState<string | null>(null)

  // The organization's requests, then the donors on each open one (for "Confirm donations").
  useEffect(() => {
    fetchMine()
      .then(() => {
        const open = useRequestStore.getState().requests.filter((r) => r.isMine && isOpen(r))
        return Promise.all(open.map((r) => fetchForRequest(r.id)))
      })
      .catch(() => {})
  }, [fetchMine, fetchForRequest])

  // An org admin sees how many join requests are waiting.
  const orgId = membership?.orgId
  const isOrgAdmin = membership?.level === 'org_admin'
  const joinRequests = useOrganizationStore((s) => s.joinRequests)
  const fetchForMember = useOrganizationStore((s) => s.fetchForMember)
  useEffect(() => {
    if (!orgId) return
    fetchForMember(orgId, isOrgAdmin).catch(() => {})
    fetchDesk(orgId).catch(() => {})
  }, [orgId, isOrgAdmin, fetchForMember, fetchDesk])

  if (!user || !membership) return null

  const ownRequests = requests.filter(
    (r) => r.isMine && (r.status === 'pending' || isOpen(r)),
  )
  const awaiting = responses.filter(
    (r) => r.status === 'awaiting' && ownRequests.some((req) => req.id === r.requestId),
  )

  // The backend's message says who got there first when someone else already handled it.
  function decideWalkIn(id: string, outcome: WalkInOutcome) {
    setWalkInError(null)
    resolveWalkIn(id, outcome, membership!.orgId).catch((err) =>
      setWalkInError(err instanceof Error ? err.message : 'Something went wrong.'),
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:grid nav:grid-cols-[1.6fr_1fr] nav:items-start nav:gap-7 nav:pt-8 nav:pb-12">
      <div className="flex flex-col gap-6 nav:gap-5">
        <div>
          <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Hi, {user.name.split(' ')[0]}</h1>
          <p className="mt-1 text-[13px] text-soft">
            {membership.position} at {membership.orgName}
          </p>
        </div>

        <div className="flex gap-2.5">
          <Metric value={ownRequests.length} label="Open requests" />
          <Metric value={awaiting.length} label="Donors on the way" />
          <Metric value={waitingWalkIns.length} label="Walk-ins waiting" />
        </div>

        {joinRequests.length > 0 && (
          <Link
            to="/profile/organization"
            className="flex items-center gap-2.5 rounded-2xl bg-warning-tint px-3.5 py-3 text-[13px] text-warning"
          >
            <IconUsers size={16} className="shrink-0" />
            <span>
              {joinRequests.length} staff join request{joinRequests.length > 1 ? 's are' : ' is'} waiting for you.
            </span>
          </Link>
        )}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Walk-ins at the desk</h2>
            <Link to="/donations" className="text-[13px] font-semibold text-brand">
              See history
            </Link>
          </div>
          {walkInError && (
            <div className="mb-2.5">
              <Note tone="bad">{walkInError}</Note>
            </div>
          )}
          {waitingWalkIns.length === 0 ? (
            <Empty
              title="No walk-ins right now"
              body="When a donor taps I am here, the bot messages approved staff and the donor shows up here."
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {waitingWalkIns.map((w) => (
                <article key={w.id} className="rounded-2xl border border-line bg-surface p-3.5">
                  <div className="flex items-center gap-3">
                    {w.donor.bloodType && <BloodTypeAvatar bloodType={w.donor.bloodType} />}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{w.donor.name}</div>
                      <div className="mt-0.5 text-xs text-soft">
                        Walk-in donor at the desk, {timeAgo(w.arrivedAt ?? w.goingAt)}
                      </div>
                    </div>
                    <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">
                      Waiting
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-soft">The bot sent this to all approved staff. The first tap decides.</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <WalkInButton label="Donated" primary onClick={() => decideWalkIn(w.id, 'donated')} />
                    <WalkInButton label="Not eligible today" onClick={() => decideWalkIn(w.id, 'ineligible')} />
                    <WalkInButton label="Did not come" onClick={() => decideWalkIn(w.id, 'noshow')} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-[15px] font-semibold">Confirm donations</h2>
          {awaiting.length === 0 ? (
            <Empty
              title="Nothing to confirm"
              body="Donors who respond to your requests show up here once they are on the way."
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {awaiting.map((r) => {
                const request = ownRequests.find((req) => req.id === r.requestId)!
                return (
                  <article key={r.id} className="rounded-2xl border border-line bg-surface p-3.5">
                    <div className="flex items-center gap-3">
                      <BloodTypeAvatar bloodType={r.bloodType} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{r.donorName}</div>
                        <div className="mt-0.5 text-xs text-soft">
                          Donating for {request.hospital}, {request.units} unit{request.units > 1 ? 's' : ''} needed
                        </div>
                      </div>
                      <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">
                        On the way
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs text-soft">
                      {notYetIds.includes(r.id)
                        ? 'OK. The request stays open, and we will ask again later.'
                        : `Did you receive the blood from ${r.donorName.split(' ')[0]}?`}
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <WalkInButton
                        label="Yes, received"
                        primary
                        onClick={() => confirm(r.id, r.requestId).catch(() => {})}
                      />
                      <WalkInButton
                        label="Not yet"
                        onClick={() =>
                          notYet(r.id, r.requestId)
                            .then(() => setNotYetIds((ids) => [...ids, r.id]))
                            .catch(() => {})
                        }
                      />
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-6 nav:gap-5">
        <section>
          <h2 className="mb-3 text-[15px] font-semibold">Quick actions</h2>
          <div className="flex gap-3">
            <QuickAction to="/requests/new" icon={IconDrop}>New request</QuickAction>
            <QuickAction to="/profile/organization" icon={IconBuilding}>Organization</QuickAction>
            <QuickAction to="/profile" icon={IconClipboard}>Profile</QuickAction>
          </div>
        </section>

        <section className="nav:rounded-2xl nav:border nav:border-line nav:bg-surface nav:p-[18px]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Your requests</h2>
            <Link to="/activity" className="text-[13px] font-semibold text-brand">
              See all
            </Link>
          </div>
          {ownRequests.length === 0 ? (
            <p className="text-xs text-soft">No open requests. Verified staff requests go straight to donors.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {ownRequests.slice(0, 3).map((r) => (
                <Link
                  key={r.id}
                  to={`/requests/${r.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 nav:bg-background"
                >
                  <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{r.hospital}</div>
                    <div className="mt-0.5 text-xs text-soft">{timeAgo(r.createdAt)}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-line bg-surface px-2 py-3.5 text-center">
      <div className="font-display text-xl font-bold">{value}</div>
      <div className="mt-0.5 text-[11px] text-soft">{label}</div>
    </div>
  )
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-soft">{body}</p>
    </div>
  )
}

function WalkInButton({ label, primary, onClick }: { label: string; primary?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        primary
          ? 'min-h-10 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white'
          : 'min-h-10 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink'
      }
    >
      {label}
    </button>
  )
}

function QuickAction({
  to,
  icon: Icon,
  children,
}: {
  to: string
  icon: typeof IconDrop
  children: string
}) {
  return (
    <Link to={to} className="flex flex-1 flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface py-4 text-ink">
      <Icon size={20} className="text-brand" />
      <span className="text-center text-[11px] font-medium">{children}</span>
    </Link>
  )
}
