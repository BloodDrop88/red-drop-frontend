import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  getOrganization,
  leaveMembership,
  ORGANIZATION_TYPE_LABEL,
  type ApiJoinRequest,
  type ApiMember,
  type ApiOrganization,
} from '../api/organizations'
import { IconBuilding, IconChevronLeft, IconUser } from '../components/icons'
import { Note } from '../components/ui/Note'
import { cn, formatDate } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useOrganizationStore } from '../stores/organizationStore'

export default function Organization() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const applyMe = useAuthStore((s) => s.applyMe)
  const membership = user?.memberships[0]
  const members = useOrganizationStore((s) => s.members)
  const joinRequests = useOrganizationStore((s) => s.joinRequests)
  const fetchForMember = useOrganizationStore((s) => s.fetchForMember)
  const [organization, setOrganization] = useState<ApiOrganization | null>(null)
  const [confirmingLeave, setConfirmingLeave] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const orgId = membership?.orgId
  const active = membership?.status === 'active'
  const isOrgAdmin = active && membership?.level === 'org_admin'

  useEffect(() => {
    if (!orgId) return
    getOrganization(orgId)
      .then(setOrganization)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load this organization.'))
  }, [orgId])

  // Also runs again when the request is approved, because `active` changes with /me.
  useEffect(() => {
    if (!orgId || !active) return
    fetchForMember(orgId, !!isOrgAdmin).catch((err) =>
      setError(err instanceof Error ? err.message : 'Could not load the members.'),
    )
  }, [orgId, active, isOrgAdmin, fetchForMember])

  if (!membership) return <Navigate to="/profile" replace />

  async function leave() {
    setLeaving(true)
    setError(null)
    try {
      applyMe(await leaveMembership())
      navigate('/profile', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setConfirmingLeave(false)
    } finally {
      setLeaving(false)
    }
  }

  const applyingToRegister = !active && membership.level === 'org_admin'
  const leaveLabel = active ? 'Leave organization' : applyingToRegister ? 'Withdraw registration' : 'Withdraw request'

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-5 pb-6 nav:max-w-none nav:rounded-[32px] nav:p-8 nav:glass">
      <div className="flex items-center gap-3.5 nav:pr-14">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full glass text-ink nav:hidden"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">Organization</h1>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-brand-tint text-brand">
          <IconBuilding size={30} />
        </span>
        <span className="text-lg font-extrabold">{membership.orgName}</span>
        {organization && <span className="text-[13px] text-soft">{ORGANIZATION_TYPE_LABEL[organization.type]}</span>}
        <span
          className={cn(
            'mt-0.5 rounded-full px-3 py-1 text-xs font-bold',
            active ? 'bg-green-tint text-green' : 'bg-warning-tint text-warning',
          )}
        >
          {active ? 'Active member' : 'Pending approval'}
        </span>
      </div>

      {error && <Note tone="bad">{error}</Note>}

      {active ? (
        <Note tone="ok">Requests you post are sent to donors right away, with no document upload.</Note>
      ) : applyingToRegister ? (
        <Note tone="warn">A platform admin is checking this organization. Until then your requests need a document.</Note>
      ) : (
        <Note tone="warn">The organization admin has not reviewed your request yet. Until then your requests need a document.</Note>
      )}

      <div className="tile overflow-hidden rounded-3xl">
        <Row label="Your role" value={membership.position} />
        <Row
          label="Member since"
          value={membership.memberSince ? formatDate(new Date(membership.memberSince)) : active ? 'Not recorded' : 'Requested'}
        />
        {organization && (
          <>
            <Row label="Address" value={organization.address} />
            <Row label="Contact" value={organization.phone ?? 'Not listed'} last />
          </>
        )}
      </div>

      {isOrgAdmin && (
        <section>
          <h2 className="mb-3.5 text-lg font-bold text-brand nav:text-xl">Join requests ({joinRequests.length})</h2>
          {joinRequests.length === 0 ? (
            <div className="tile flex flex-col items-center gap-1.5 rounded-3xl px-4 py-9 text-center">
              <p className="text-[15px] font-bold">No join requests</p>
              <p className="text-[13px] text-soft">When someone asks to join your organization, you review it here.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {joinRequests.map((request) => (
                <JoinRequestCard key={request.id} request={request} />
              ))}
            </div>
          )}
        </section>
      )}

      {active && (
        <section>
          <h2 className="mb-3.5 text-lg font-bold text-brand nav:text-xl">Members ({members.length})</h2>
          {isOrgAdmin && (
            <p className="-mt-1 mb-3 text-xs text-soft">
              Admins review join requests and manage members. To hand the organization over, make someone else an
              admin, then step down or leave.
            </p>
          )}
          <div className="tile overflow-hidden rounded-3xl">
            {members.map((member, index) => (
              <MemberRow
                key={member.id}
                member={member}
                organizationId={membership.orgId}
                canManage={!!isOrgAdmin}
                adminCount={members.filter((m) => m.role === 'org_admin').length}
                last={index === members.length - 1}
              />
            ))}
          </div>
        </section>
      )}

      {confirmingLeave ? (
        <div className="tile flex flex-col gap-3 rounded-3xl p-5">
          <p className="text-[15px] font-bold">
            {active ? `Leave ${membership.orgName}?` : `Withdraw from ${membership.orgName}?`}
          </p>
          <p className="text-xs text-soft">
            {active
              ? 'Requests you post will need a document and admin approval again.'
              : applyingToRegister
                ? 'The registration ends, and you can send a new one later.'
                : 'You can send a new request later.'}
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmingLeave(false)}
              className="h-12 flex-1 rounded-full bg-neutral-tint text-sm font-bold"
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={leave}
              disabled={leaving}
              className="h-12 flex-1 rounded-full bg-brand text-sm font-extrabold text-white disabled:opacity-60"
            >
              {leaving ? 'Working…' : leaveLabel}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingLeave(true)}
          className="text-center text-sm font-bold text-brand"
        >
          {leaveLabel}
        </button>
      )}
    </main>
  )
}

// One member. An org admin can make a member admin, make another admin staff, or step down themselves while
// another admin remains (the server refuses the last admin anyway). Each change is confirmed first.
function MemberRow({
  member,
  organizationId,
  canManage,
  adminCount,
  last,
}: {
  member: ApiMember
  organizationId: string
  canManage: boolean
  adminCount: number
  last: boolean
}) {
  const changeRole = useOrganizationStore((s) => s.changeRole)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isAdmin = member.role === 'org_admin'
  const nextRole = isAdmin ? 'staff' : 'org_admin'
  const action = !canManage
    ? null
    : !isAdmin
      ? { label: 'Make admin', question: `Make ${member.name} an admin?`, detail: 'They can review join requests and manage members, like you.' }
      : member.isMe
        ? adminCount > 1
          ? { label: 'Step down', question: 'Step down to staff?', detail: 'You will no longer review join requests or manage members.' }
          : null
        : { label: 'Make staff', question: `Make ${member.name} staff?`, detail: 'They will no longer review join requests or manage members.' }

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await changeRole(organizationId, member.id, nextRole)
      setConfirming(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-3 px-4 py-3.5', !last && 'border-b border-line')}>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-extrabold text-brand">
          {member.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">
            {member.name}
            {member.isMe && <span className="font-medium text-soft"> (you)</span>}
          </div>
          <div className="mt-0.5 text-[13px] text-soft">{member.title ?? 'Staff'}</div>
        </div>
        {isAdmin && <span className="rounded-lg bg-neutral-tint px-2 py-1 text-[11px] font-bold text-ink">Admin</span>}
        {action && !confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="h-9 shrink-0 rounded-full bg-neutral-tint px-4 text-xs font-bold text-brand"
          >
            {action.label}
          </button>
        )}
      </div>
      {error && <Note tone="bad">{error}</Note>}
      {action && confirming && (
        <div className="flex flex-col gap-2.5 rounded-2xl bg-neutral-tint p-4">
          <p className="text-sm font-bold">{action.question}</p>
          <p className="text-xs text-soft">{action.detail}</p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfirming(false)
                setError(null)
              }}
              className="h-11 flex-1 rounded-full glass text-sm font-bold"
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={busy}
              className="h-11 flex-1 rounded-full bg-brand text-sm font-extrabold text-white disabled:opacity-60"
            >
              {busy ? 'Working…' : action.label}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function JoinRequestCard({ request }: { request: ApiJoinRequest }) {
  const approve = useOrganizationStore((s) => s.approveJoinRequest)
  const decline = useOrganizationStore((s) => s.declineJoinRequest)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: typeof approve) {
    setBusy(true)
    setError(null)
    try {
      await action(request.id, request.organizationId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <article className="tile flex flex-col gap-3 rounded-3xl p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">
          <IconUser size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">{request.name}</div>
          <div className="mt-0.5 text-[13px] text-soft">
            {request.title}
            {request.staffId ? `, staff ID ${request.staffId}` : ''}
          </div>
          {request.phone && (
            <a href={`tel:${request.phone}`} className="mt-0.5 block text-[13px] font-bold text-brand">
              {request.phone}
            </a>
          )}
        </div>
        <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-bold text-warning">Pending</span>
      </div>
      {error && <Note tone="bad">{error}</Note>}
      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(decline)}
          className="h-12 flex-1 rounded-full bg-neutral-tint text-sm font-bold disabled:opacity-60"
        >
          Decline
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(approve)}
          className="h-12 flex-1 rounded-full bg-brand text-sm font-extrabold text-white disabled:opacity-60"
        >
          Approve
        </button>
      </div>
    </article>
  )
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 px-4 py-3.5', !last && 'border-b border-line')}>
      <span className="shrink-0 text-[13px] text-soft">{label}</span>
      <span className="text-right text-[15px] font-bold">{value}</span>
    </div>
  )
}
