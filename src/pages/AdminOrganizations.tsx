import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  adminListJoinRequests,
  approveJoinRequest,
  declineJoinRequest,
  getOrganizationDocumentLink,
  ORGANIZATION_TYPE_LABEL,
  type ApiAdminJoinRequest,
  type ApiAdminOrganization,
} from '../api/organizations'
import { IconBuilding, IconFile } from '../components/icons'
import { Note } from '../components/ui/Note'
import { cn } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useOrganizationStore } from '../stores/organizationStore'

export default function AdminOrganizations() {
  const user = useAuthStore((s) => s.user)
  const organizations = useOrganizationStore((s) => s.adminOrganizations)
  const fetchForAdmin = useOrganizationStore((s) => s.fetchForAdmin)
  const [error, setError] = useState<string | null>(null)
  const [joinRequests, setJoinRequests] = useState<ApiAdminJoinRequest[]>([])
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return
    fetchForAdmin().catch((err) => setError(err instanceof Error ? err.message : 'Could not load organizations.'))
    adminListJoinRequests()
      .then(setJoinRequests)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load join requests.'))
  }, [isAdmin, fetchForAdmin])

  if (!isAdmin) return <Navigate to="/" replace />

  const pending = organizations.filter((o) => o.status === 'pending')
  const verified = organizations.filter((o) => o.status === 'verified')

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-6 px-5 pt-7 pb-10 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <h1 className="text-[22px] font-extrabold nav:text-2xl">Organizations</h1>

      {error && <Note tone="bad">{error}</Note>}

      {joinRequests.length > 0 && (
        <section>
          <h2 className="text-[15px] font-semibold">Join requests waiting for an admin ({joinRequests.length})</h2>
          <p className="mt-1 mb-3 text-[13px] text-soft">
            These organizations have no admin on Red Drop yet, so you decide. Make the first trusted person their admin,
            and they review the next requests themselves.
          </p>
          <div className="grid gap-2.5 nav:grid-cols-2">
            {joinRequests.map((request) => (
              <JoinRequestCard
                key={request.id}
                request={request}
                onDone={() => setJoinRequests((list) => list.filter((r) => r.id !== request.id))}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-[15px] font-semibold">To verify ({pending.length})</h2>
        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl glass py-12 text-center">
            <p className="text-sm font-semibold">Nothing to verify</p>
            <p className="text-xs text-soft">New organization registrations show up here.</p>
          </div>
        ) : (
          <div className="grid gap-2.5 nav:grid-cols-2">
            {pending.map((organization) => (
              <RegistrationCard key={organization.id} organization={organization} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[15px] font-semibold">Verified organizations ({verified.length})</h2>
        <div className="overflow-hidden rounded-3xl glass">
          {verified.map((organization, index) => (
            <div
              key={organization.id}
              className={cn('flex items-center gap-3 px-4 py-3', index < verified.length - 1 && 'border-b border-line')}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
                <IconBuilding size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{organization.name}</div>
                <div className="mt-0.5 text-xs text-soft">
                  {ORGANIZATION_TYPE_LABEL[organization.type]}, {organization.address}
                </div>
              </div>
              <span className="rounded-lg bg-green-tint px-2 py-1 text-[11px] font-semibold text-green">Verified</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

// What an admin confirms against the licence before verifying an organization.
const ORG_CHECKS = [
  { id: 'licence', label: 'Licence is valid and in the organization’s name' },
  { id: 'address', label: 'Address matches a real facility' },
  { id: 'contact', label: 'Called the contact person and they confirmed' },
]

function RegistrationCard({ organization }: { organization: ApiAdminOrganization }) {
  const verify = useOrganizationStore((s) => s.verify)
  const decline = useOrganizationStore((s) => s.decline)
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const ready = checked.length === ORG_CHECKS.length

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  // The new tab is opened inside the tap, because browsers block pop-ups opened after waiting for the network;
  // it then goes to the short-lived link.
  async function openDocument() {
    const tab = window.open('', '_blank')
    setError(null)
    try {
      const { url } = await getOrganizationDocumentLink(organization.id)
      if (tab) tab.location.href = url
      else window.location.href = url
    } catch (err) {
      tab?.close()
      setError(err instanceof Error ? err.message : 'Could not open the document.')
    }
  }

  return (
    <article className="flex flex-col gap-3 rounded-3xl glass p-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
          <IconBuilding size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{organization.name}</div>
          <div className="mt-0.5 text-xs text-soft">
            {ORGANIZATION_TYPE_LABEL[organization.type]}, {organization.address}
          </div>
        </div>
        <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">Pending</span>
      </div>

      <p className="text-xs text-soft">
        Applicant: {organization.applicant ? `${organization.applicant.name}, ${organization.applicant.contact}` : 'unknown'}
        {organization.phone ? `. Organization phone: ${organization.phone}` : ''}
      </p>

      {organization.document ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-neutral-tint px-3 py-2.5">
          <IconFile size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{organization.document.name}</span>
          <button type="button" onClick={openDocument} className="text-[13px] font-semibold text-brand">
            View
          </button>
        </div>
      ) : (
        <p className="text-xs text-soft">No document attached.</p>
      )}

      {error && <Note tone="bad">{error}</Note>}

      {declining ? (
        <div className="flex flex-col gap-2.5">
          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold">Why are you declining it?</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. The document is not readable."
              className="h-20 resize-none rounded-2xl border border-transparent bg-background p-4 text-sm transition focus:border-brand focus:bg-surface focus:outline-none"
            />
          </label>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setDeclining(false)}
              className="flex-1 rounded-full bg-neutral-tint py-3 text-sm font-semibold"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy || !reason.trim()}
              onClick={() => run(() => decline(organization.id, reason.trim()))}
              className="flex-1 rounded-full bg-brand py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              Send decline
            </button>
          </div>
        </div>
      ) : (
        <>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[13px] font-bold">Check before verifying</legend>
          {ORG_CHECKS.map((c) => {
            const on = checked.includes(c.id)
            return (
              <label
                key={c.id}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition ${on ? 'bg-green-tint' : 'bg-background'}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setChecked((ids) => (on ? ids.filter((id) => id !== c.id) : [...ids, c.id]))}
                  className="size-[18px] accent-[#1e7a46]"
                />
                {c.label}
              </label>
            )
          })}
        </fieldset>
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => setDeclining(true)}
            className="flex-1 rounded-full bg-neutral-tint py-3 text-sm font-semibold disabled:opacity-60"
          >
            Decline
          </button>
          <button
            type="button"
            disabled={busy || !ready}
            onClick={() => run(() => verify(organization.id))}
            className="flex-1 rounded-full bg-brand py-3 text-sm font-extrabold text-white disabled:opacity-40"
          >
            Verify organization
          </button>
        </div>
        </>
      )}
    </article>
  )
}

// A join request to an organization with no admin: approve as its admin, approve as staff, or decline.
function JoinRequestCard({ request, onDone }: { request: ApiAdminJoinRequest; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl glass p-4">
      <div>
        <div className="text-sm font-bold">{request.name}</div>
        <div className="mt-0.5 text-xs text-soft">
          {request.title ?? 'Staff'} at {request.organizationName}
        </div>
        <div className="mt-1.5 text-xs text-label">
          {request.phone && <>Phone {request.phone}</>}
          {request.staffId && <> · Staff ID {request.staffId}</>}
        </div>
      </div>
      {error && <Note tone="bad">{error}</Note>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => approveJoinRequest(request.id, 'org_admin'))}
          className="h-10 flex-1 rounded-full bg-brand px-3 text-[13px] font-bold text-white disabled:opacity-60"
        >
          Approve as admin
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => approveJoinRequest(request.id, 'staff'))}
          className="h-10 flex-1 rounded-full bg-neutral-tint px-3 text-[13px] font-bold text-ink disabled:opacity-60"
        >
          Approve as staff
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => declineJoinRequest(request.id))}
          className="h-10 rounded-full px-3 text-[13px] font-bold text-brand disabled:opacity-60"
        >
          Decline
        </button>
      </div>
    </div>
  )
}
