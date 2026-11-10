import { useEffect, useState, type ReactNode } from 'react'
import { Link } from '../lib/links'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { IconBuilding, IconClipboard, IconDrop } from '../components/icons'
import { Shortcut } from '../components/ui/Shortcut'
import { StatCard } from '../components/ui/StatCard'
import { Note } from '../components/ui/Note'
import { cn, timeAgo } from '../lib/format'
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

  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-5 pb-6 nav:max-w-none nav:gap-7 nav:rounded-[32px] nav:p-8 nav:glass">
      <header className="flex flex-col gap-1.5 nav:pr-14">
        <span className="hidden text-[13px] font-semibold text-soft nav:block">{today}</span>
        <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">
          {greeting}, {user.name.split(' ')[0]}
        </h1>
        <p className="text-[13px] text-soft">
          {membership.position} at {membership.orgName}
        </p>
      </header>

      <section className={cn('grid grid-cols-2 gap-3', isOrgAdmin ? 'nav:grid-cols-4' : 'nav:grid-cols-3')}>
        <StatCard
          tone="brand"
          label="Open requests"
          value={ownRequests.length}
          note="Posted by your organization"
          className={isOrgAdmin ? undefined : 'col-span-2 nav:col-span-1'}
        />
        <StatCard label="Donors on the way" value={awaiting.length} note="Waiting for you to confirm" />
        <StatCard label="Walk-ins waiting" value={waitingWalkIns.length} note="At the desk now" />
        {isOrgAdmin && (
          <StatCard
            to="/profile/organization"
            label="Staff join requests"
            value={joinRequests.length}
            note={joinRequests.length ? 'Waiting for you to review' : 'Nothing waiting'}
            action={joinRequests.length ? 'Review now' : undefined}
          />
        )}
      </section>

      <div className="flex flex-col gap-7 nav:grid nav:grid-cols-[1.6fr_1fr] nav:items-start nav:gap-8">
        <div className="flex flex-col gap-7">
          <Section title="Walk-ins at the desk" action={{ to: '/donations', label: 'See history' }}>
            {walkInError && <Note tone="bad">{walkInError}</Note>}
            {waitingWalkIns.length === 0 ? (
              <Empty
                title="No walk-ins right now"
                body="When a donor taps I am here, the bot messages approved staff and the donor shows up here."
              />
            ) : (
              <div className="flex flex-col gap-2.5">
                {waitingWalkIns.map((w) => (
                  <article key={w.id} className="tile flex flex-col gap-3 rounded-3xl p-4">
                    <div className="flex items-center gap-3">
                      {w.donor.bloodType && <BloodTypeAvatar bloodType={w.donor.bloodType} />}
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-bold">{w.donor.name}</div>
                        <div className="mt-0.5 text-[13px] text-soft">
                          Walk-in donor at the desk, {timeAgo(w.arrivedAt ?? w.goingAt)}
                        </div>
                      </div>
                      <Tag>Waiting</Tag>
                    </div>
                    <p className="text-[13px] text-soft">The bot sent this to all approved staff. The first tap decides.</p>
                    <div className="flex flex-wrap gap-2">
                      <ActionButton label="Donated" primary onClick={() => decideWalkIn(w.id, 'donated')} />
                      <ActionButton label="Not eligible today" onClick={() => decideWalkIn(w.id, 'ineligible')} />
                      <ActionButton label="Did not come" onClick={() => decideWalkIn(w.id, 'noshow')} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section title="Confirm donations">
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
                    <article key={r.id} className="tile flex flex-col gap-3 rounded-3xl p-4">
                      <div className="flex items-center gap-3">
                        <BloodTypeAvatar bloodType={r.bloodType} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-bold">{r.donorName}</div>
                          <div className="mt-0.5 text-[13px] text-soft">
                            Donating for {request.hospital}, {request.units} unit{request.units > 1 ? 's' : ''} needed
                          </div>
                        </div>
                        <Tag>On the way</Tag>
                      </div>
                      <p className="text-[13px] text-soft">
                        {notYetIds.includes(r.id)
                          ? 'OK. The request stays open, and we will ask again later.'
                          : `Did you receive the blood from ${r.donorName.split(' ')[0]}?`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          label="Yes, received"
                          primary
                          onClick={() => confirm(r.id, r.requestId).catch(() => {})}
                        />
                        <ActionButton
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
          </Section>
        </div>

        <div className="flex flex-col gap-7">
          <Section title="Quick actions">
            <div className="grid grid-cols-3 gap-2.5">
              <Shortcut to="/requests/new" icon={IconDrop}>
                New request
              </Shortcut>
              <Shortcut to="/profile/organization" icon={IconBuilding}>
                Organization
              </Shortcut>
              <Shortcut to="/profile" icon={IconClipboard}>
                Profile
              </Shortcut>
            </div>
          </Section>

          <Section title="Your requests" action={{ to: '/requests', label: 'See all' }}>
            {ownRequests.length === 0 ? (
              <Empty title="No open requests" body="Verified staff requests go straight to donors." />
            ) : (
              <div className="flex flex-col gap-2.5">
                {ownRequests.slice(0, 3).map((r) => (
                  <Link key={r.id} to={`/requests/${r.id}`} className="tile flex items-center gap-3 rounded-3xl px-4 py-3">
                    <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-bold">{r.hospital}</div>
                      <div className="mt-0.5 text-[13px] text-soft">{timeAgo(r.createdAt)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </main>
  )
}

// A titled block, in the same style as the donor and admin screens.
function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-brand nav:text-xl">{title}</h2>
        {action && (
          <Link to={action.to} className="text-sm font-bold text-brand">
            {action.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

function Tag({ children }: { children: ReactNode }) {
  return <span className="shrink-0 rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-bold text-warning">{children}</span>
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="tile flex flex-col items-center gap-1.5 rounded-3xl px-4 py-9 text-center">
      <p className="text-[15px] font-bold">{title}</p>
      <p className="text-[13px] text-soft">{body}</p>
    </div>
  )
}

function ActionButton({ label, primary, onClick }: { label: string; primary?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-11 rounded-full px-5 text-[13px] font-bold transition active:scale-[0.97]',
        primary ? 'bg-brand font-extrabold text-white shadow-[0_8px_18px_rgb(184_50_63/0.25)]' : 'bg-neutral-tint text-ink',
      )}
    >
      {label}
    </button>
  )
}
