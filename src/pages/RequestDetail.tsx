import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Link } from '../lib/links'
import { IconChevronLeft, IconDrop, IconFile, IconPin } from '../components/icons'
import { Note } from '../components/ui/Note'
import { StatusTag } from '../components/ui/StatusTag'
import { Card } from '../components/ui/Card'
import { RequestTimeline } from '../components/requests/RequestTimeline'
import { canDonate, isEligible, nextEligibleDate } from '../lib/blood'
import { REVIEW_CHECKS } from '../lib/review'
import { cn, formatDate, formatDistance, timeAgo } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { isOpen, useRequestStore } from '../stores/requestStore'
import { isActiveResponse, responsesForRequest, useResponseStore } from '../stores/responseStore'
import { getDocumentLink } from '../api/requests'
import type { BloodRequest, ResponseStatus } from '../types'

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const requests = useRequestStore((s) => s.requests)
  const fetchOne = useRequestStore((s) => s.fetchOne)
  const approve = useRequestStore((s) => s.approve)
  const reject = useRequestStore((s) => s.reject)
  const cancel = useRequestStore((s) => s.cancel)
  const confirmWaiting = useRequestStore((s) => s.confirmWaiting)
  const closeStale = useRequestStore((s) => s.closeStale)
  const responses = useResponseStore((s) => s.responses)
  const respond = useResponseStore((s) => s.respond)
  const withdraw = useResponseStore((s) => s.withdraw)
  const confirm = useResponseStore((s) => s.confirm)
  const notYet = useResponseStore((s) => s.notYet)
  const fetchForRequest = useResponseStore((s) => s.fetchForRequest)
  // The id whose fresh copy has finished loading; anything else is still loading.
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const loading = loadedId !== id
  const [actionError, setActionError] = useState<string | null>(null)
  const [openingDocument, setOpeningDocument] = useState(false)

  // Always load a fresh copy: the cached one may be from the feed and out of date.
  useEffect(() => {
    if (!id) return
    fetchOne(id)
      .catch(() => null)
      .finally(() => setLoadedId(id))
  }, [id, fetchOne])

  const request = requests.find((r) => r.id === id)
  // Only the requester, their organization and admins see who is on the way.
  const canSeeDonors = !!request?.isMine || user?.role === 'admin'
  useEffect(() => {
    if (id && canSeeDonors) fetchForRequest(id).catch(() => {})
  }, [id, canSeeDonors, fetchForRequest])

  if (loading && !request) {
    return (
      <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center px-5 text-center">
        <p className="text-sm text-soft">Loading request…</p>
      </main>
    )
  }
  if (!request || !user) {
    return (
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-2 px-5 text-center">
        <p className="text-sm font-semibold">Request not found</p>
        <Link to="/requests" className="text-sm font-semibold text-brand">
          Back to requests
        </Link>
      </main>
    )
  }

  const isMine = !!request.isMine
  const isAdmin = user.role === 'admin'
  // The viewer's own response, while it still counts (on the way or confirmed).
  const myResponse = request.myResponse && isActiveResponse(request.myResponse.status) ? request.myResponse : undefined
  const requestResponses = responsesForRequest(responses, request.id).filter((r) => isActiveResponse(r.status))

  // Opens the document in a new tab. The tab is opened straight away, inside the tap, because browsers block
  // pop-ups opened after waiting for the network; it then goes to the short-lived link.
  async function openDocument() {
    if (!request) return
    const tab = window.open('', '_blank')
    setOpeningDocument(true)
    setActionError(null)
    try {
      const { url } = await getDocumentLink(request.id)
      if (tab) tab.location.href = url
      else window.location.assign(url)
    } catch (err) {
      tab?.close()
      setActionError(err instanceof Error ? err.message : 'Could not open the document.')
    } finally {
      setOpeningDocument(false)
    }
  }

  // Runs an action against the API and shows the backend's message if it refuses (for example 409 already handled).
  async function run(action: () => Promise<void>) {
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  const confirmedUnits = request.unitsConfirmed ?? 0
  const stillNeeded = Math.max(request.units - confirmedUnits, 0)
  // Shown to a donor looking at someone else's request: does their blood fit the patient's?
  const showMatch = !isMine && !isAdmin && !!donor
  const matches = !!donor && canDonate(donor.bloodType, request.bloodType)
  const urgencyLabel = request.urgency[0].toUpperCase() + request.urgency.slice(1)

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-5 pb-10 nav:max-w-[1100px] nav:gap-6 nav:px-8 nav:pt-8">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full glass text-ink transition active:scale-95"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="text-[22px] font-extrabold tracking-tight">Request details</h1>
      </div>

      <div className="rd-stagger flex flex-col gap-5 nav:grid nav:grid-cols-2 nav:items-stretch nav:gap-6">
        <section
          className={cn(
            'relative flex flex-col overflow-hidden rounded-[28px] p-6 text-white nav:rounded-[32px] nav:p-8',
            request.urgency === 'normal'
              ? 'bg-banner'
              : 'bg-brand shadow-[0_20px_44px_rgb(184_50_63/0.24)]',
          )}
        >
          <IconDrop
            size={300}
            strokeWidth={0.6}
            className="absolute -top-8 -right-24 opacity-10"
          />
          <div className="relative flex items-center justify-between gap-3">
            <span
              className={cn(
                'flex h-[30px] items-center rounded-full bg-white px-3.5 text-xs font-extrabold tracking-[0.5px] uppercase',
                request.urgency === 'normal' ? 'text-[#1f1b1b]' : 'text-brand',
              )}
            >
              {request.urgency} · posted {timeAgo(request.createdAt)}
            </span>
            <StatusTag status={request.status} />
          </div>
          <h2 className="relative mt-5 text-[28px] leading-tight font-extrabold tracking-tight nav:text-[34px]">
            {request.hospital}
          </h2>
          <p className="relative mt-1.5 text-[15px] text-[#ffe3e5]">
            {[request.hospitalAddress, request.distanceKm !== undefined ? `${formatDistance(request.distanceKm)} away` : null]
              .filter(Boolean)
              .join(' · ') || 'Location not listed'}
          </p>

          <div className="relative mt-8 flex items-center justify-center gap-6 nav:gap-9">
            {showMatch && donor ? (
              <>
                <BloodCircle label="You" type={donor.bloodType} />
                <div className="flex flex-col items-center gap-2.5 pb-7">
                  <svg width="56" height="20" viewBox="0 0 56 20" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 10h50M44 3l8 7-8 7" />
                  </svg>
                  <span
                    className={cn(
                      'flex h-[26px] items-center rounded-full bg-white px-3 text-xs font-extrabold',
                      matches ? 'text-[#1e7a46]' : 'text-brand',
                    )}
                  >
                    {matches ? 'MATCH' : 'NO MATCH'}
                  </span>
                </div>
                <BloodCircle label="Patient" type={request.bloodType} filled />
              </>
            ) : (
              <BloodCircle label="Patient needs" type={request.bloodType} filled />
            )}
          </div>

          <div className="relative mt-8 grid grid-cols-3 rounded-[22px] bg-black/15 py-[18px] text-center">
            <HeroStat value={request.units} label="Units needed" />
            <HeroStat value={confirmedUnits} label="Confirmed" bordered />
            <HeroStat value={stillNeeded} label="Still needed" accent />
          </div>
        </section>

        <div className="rd-stagger flex flex-col gap-5 nav:gap-6">
          <Card className="flex flex-col gap-5 rounded-[28px] p-6 nav:rounded-[32px] nav:p-8">
            <h2 className="text-xl font-bold text-brand">Request details</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
              <Fact label="Blood type" value={request.bloodType} />
              <Fact label="Units needed" value={String(request.units)} />
              <Fact label="Urgency" value={urgencyLabel} />
              <Fact label="Posted" value={timeAgo(request.createdAt)} />
            </dl>
            {request.notes && (
              <div className="flex flex-col gap-2 rounded-[22px] bg-background p-5">
                <span className="text-xs font-bold tracking-[0.4px] text-soft uppercase">Note from requester</span>
                <p className="text-[15px] leading-relaxed">{request.notes}</p>
              </div>
            )}
            {request.documentName && (
              <div className="flex items-center gap-2.5 rounded-[18px] bg-background px-4 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface/60">
                  <IconFile size={16} />
                </span>
                <span className="flex-1 truncate text-sm font-medium">{request.documentName}</span>
                <span className="rounded-lg bg-green-tint px-2 py-1 text-[11px] font-bold text-green">
                  {request.documentVerified ? 'Verified' : 'Attached'}
                </span>
                <button
                  type="button"
                  onClick={openDocument}
                  disabled={openingDocument}
                  className="text-[13px] font-bold text-brand disabled:opacity-60"
                >
                  {openingDocument ? 'Opening…' : 'View'}
                </button>
              </div>
            )}
          </Card>

          <Card className="rounded-[28px] p-6 nav:rounded-[32px] nav:p-8">
            <h2 className="mb-4 text-[15px] font-bold">Progress</h2>
            <RequestTimeline request={request} />
          </Card>
        </div>
      </div>

      {actionError && <Note tone="bad">{actionError}</Note>}

      {isAdmin ? (
        <AdminActions
          status={request.status}
          stale={!!request.stale && isOpen(request)}
          onApprove={() => run(() => approve(request.id))}
          onReject={(reason) => run(() => reject(request.id, reason))}
          onConfirmWaiting={() => run(() => confirmWaiting(request.id))}
          onCloseStale={() => run(() => closeStale(request.id))}
        />
      ) : isMine ? (
        <OwnerActions
          request={request}
          responses={requestResponses}
          onCancel={() => run(() => cancel(request.id))}
          onConfirm={(responseId) => run(() => confirm(responseId, request.id))}
          onNotYet={(responseId) => run(() => notYet(responseId, request.id))}
        />
      ) : !donor ? (
        <>
          <Note tone="info">Set up a donor profile to respond to requests.</Note>
          <Link
            to="/onboarding/donor"
            className="rounded-full bg-brand py-3.5 text-center text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)]"
          >
            Set up donor profile
          </Link>
        </>
      ) : myResponse ? (
        <DonorResponseActions
          status={myResponse.status}
          request={request}
          onWithdraw={() => run(() => withdraw(myResponse.id, request.id))}
        />
      ) : !isOpen(request) ? (
        <Note tone="info">
          This request is {request.status === 'pending' ? 'still being reviewed' : request.status}.
        </Note>
      ) : !isEligible(donor.lastDonation) ? (
        <Note tone="warn">
          You can donate again on {formatDate(nextEligibleDate(donor.lastDonation)!)}.
        </Note>
      ) : !donor.availableToDonate ? (
        <Note tone="warn">You are marked as unavailable to donate right now.</Note>
      ) : canDonate(donor.bloodType, request.bloodType) ? (
        <>
          <Note tone="ok">Your blood type ({donor.bloodType}) is compatible with this request.</Note>
          <button
            type="button"
            onClick={() => run(() => respond(request.id))}
            className="rounded-full bg-brand py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition active:scale-[0.97]"
          >
            Respond
          </button>
        </>
      ) : (
        <Note tone="warn">
          Your blood type ({donor.bloodType}) cannot donate for {request.bloodType}.
        </Note>
      )}
    </main>
  )
}

function AdminActions({
  status,
  stale,
  onApprove,
  onReject,
  onConfirmWaiting,
  onCloseStale,
}: {
  status: string
  stale: boolean
  onApprove: () => void
  onReject: (reason: string) => void
  onConfirmWaiting: () => void
  onCloseStale: () => void
}) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [checked, setChecked] = useState<string[]>([])

  if (stale) {
    return (
      <>
        <Note tone="warn">
          A donor is on the way, but nobody has answered "Did you receive the blood?" for 24 hours. Check with the
          hospital, then confirm the waiting donations or close the request.
        </Note>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onCloseStale}
            className="min-h-11 min-w-[140px] flex-1 rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]"
          >
            Close request
          </button>
          <button
            type="button"
            onClick={onConfirmWaiting}
            className="min-h-11 min-w-[140px] flex-1 rounded-full bg-brand py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition active:scale-[0.97]"
          >
            Confirm waiting donations
          </button>
        </div>
      </>
    )
  }
  if (status !== 'pending') return null
  if (rejecting) {
    return (
      <div className="flex flex-col gap-2.5">
        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold">Why are you rejecting it?</span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. The document is not readable."
            className="h-16 resize-none rounded-2xl bg-background p-3.5 text-sm"
          />
        </label>
        <p className="text-xs text-soft">The requester is told this reason.</p>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setRejecting(false)}
            className="min-h-11 min-w-[140px] flex-1 rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]"
          >
            Back
          </button>
          <button
            type="button"
            disabled={!reason.trim()}
            onClick={() => onReject(reason.trim())}
            className="min-h-11 min-w-[140px] flex-1 rounded-full bg-brand py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition active:scale-[0.97] disabled:opacity-60"
          >
            Send rejection
          </button>
        </div>
      </div>
    )
  }
  const ready = checked.length === REVIEW_CHECKS.length
  return (
    <>
      <fieldset className="flex flex-col gap-2.5 rounded-3xl glass p-5 ">
        <legend className="mb-1 text-[15px] font-bold">Check before approving</legend>
        {REVIEW_CHECKS.map((c) => {
          const on = checked.includes(c.id)
          return (
            <label
              key={c.id}
              className={cn(
                'flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition',
                on ? 'bg-green-tint' : 'bg-background',
              )}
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
        <span className="text-xs text-soft">
          {ready ? 'All checked. You can approve.' : `${checked.length} of ${REVIEW_CHECKS.length} checked. Approve unlocks when all are ticked.`}
        </span>
      </fieldset>
    <div className="flex flex-wrap gap-2.5">
      <button
        type="button"
        onClick={() => setRejecting(true)}
        className="min-h-11 min-w-[140px] flex-1 rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]"
      >
        Reject
      </button>
      <button
        type="button"
        onClick={onApprove}
        disabled={!ready}
        className="min-h-11 min-w-[140px] flex-1 rounded-full bg-brand py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)] transition active:scale-[0.97] disabled:opacity-40 disabled:shadow-none"
      >
        Approve and alert donors
      </button>
    </div>
    </>
  )
}

function DonorResponseActions({
  status,
  request,
  onWithdraw,
}: {
  status: ResponseStatus
  request: BloodRequest
  onWithdraw: () => void
}) {
  if (status === 'confirmed') {
    return <Note tone="ok">Your donation for this request was confirmed. Thank you.</Note>
  }
  const directions =
    request.hospitalLat !== undefined && request.hospitalLng !== undefined
      ? `https://www.google.com/maps/dir/?api=1&destination=${request.hospitalLat},${request.hospitalLng}`
      : null
  return (
    <>
      <Note tone="ok">You responded to this request. The requester confirms once the blood arrives.</Note>
      <div className="flex flex-col gap-2 rounded-3xl glass p-5 ">
        <p className="text-sm font-semibold">Where to go</p>
        <p className="text-sm">
          {request.hospital}
          {request.hospitalAddress ? `, ${request.hospitalAddress}` : ''}
        </p>
        {request.hospitalPhone && <p className="text-xs text-soft">Hospital phone: {request.hospitalPhone}</p>}
        <p className="text-xs text-soft">Bring your ID.</p>
        {directions && (
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex items-center justify-center gap-2 rounded-full bg-neutral-tint px-4 py-3 text-[13px] font-bold"
          >
            <IconPin size={16} />
            Get directions
          </a>
        )}
      </div>
      <button type="button" onClick={onWithdraw} className="rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]">
        Withdraw
      </button>
    </>
  )
}

function OwnerActions({
  request,
  responses,
  onCancel,
  onConfirm,
  onNotYet,
}: {
  request: { id: string; status: string; units: number; rejectReason?: string; alertedCount?: number }
  responses: { id: string; donorName: string; bloodType: string; status: string; respondedAt: string }[]
  onCancel: () => void
  onConfirm: (id: string) => void
  onNotYet: (id: string) => void
}) {
  const [notYetIds, setNotYetIds] = useState<string[]>([])

  if (request.status === 'pending') {
    return (
      <>
        <Note tone="warn">An admin is checking your request. Donors are alerted only after approval.</Note>
        <button type="button" onClick={onCancel} className="rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]">
          Cancel request
        </button>
      </>
    )
  }

  if (request.status === 'rejected') {
    return (
      <>
        <Note tone="bad">
          This request was rejected{request.rejectReason ? `: ${request.rejectReason}` : '.'} You can send a new
          request with a clearer document.
        </Note>
        <Link
          to="/requests/new"
          className="rounded-full bg-brand py-3.5 text-center text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)]"
        >
          Send a new request
        </Link>
      </>
    )
  }

  if (request.status === 'verified' || request.status === 'responding') {
    const confirmedCount = responses.filter((r) => r.status === 'confirmed').length
    return (
      <>
        <Note tone="ok">
          {request.alertedCount === undefined
            ? 'Sent to matching donors.'
            : request.alertedCount === 0
              ? 'No matching donors nearby yet.'
              : `Sent to ${request.alertedCount} matching donor${request.alertedCount === 1 ? '' : 's'}.`}{' '}
          {confirmedCount} of {request.units} units confirmed.
          {responses.length === 0 && ' Waiting for the first response.'}
        </Note>
        {responses.length > 0 && (
          <div className="flex flex-col gap-2.5 rounded-3xl glass p-5 ">
            <p className="text-sm font-semibold">
              Donors ({confirmedCount} of {request.units} units received)
            </p>
            {responses.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 border-t border-line pt-2.5 first:border-t-0 first:pt-0">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-neutral-tint text-xs font-bold">
                    {r.bloodType}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{r.donorName}</div>
                    <div className="text-xs text-soft">Responded {timeAgo(r.respondedAt)}</div>
                  </div>
                  <span
                    className={
                      r.status === 'confirmed'
                        ? 'rounded-lg bg-green-tint px-2 py-1 text-[11px] font-semibold text-green'
                        : 'rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning'
                    }
                  >
                    {r.status === 'confirmed' ? 'Received' : 'On the way'}
                  </span>
                </div>
                {r.status === 'awaiting' && (
                  <>
                    {notYetIds.includes(r.id) && (
                      <p className="text-xs text-soft">OK. The request stays open, and we will ask again later.</p>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onConfirm(r.id)}
                        className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white"
                      >
                        Yes, received
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onNotYet(r.id)
                          setNotYetIds((ids) => [...ids, r.id])
                        }}
                        className="rounded-full bg-neutral-tint px-4 py-2 text-xs font-bold"
                      >
                        Not yet
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        <button type="button" onClick={onCancel} className="rounded-full bg-neutral-tint py-3.5 text-sm font-bold transition active:scale-[0.97]">
          Cancel request
        </button>
      </>
    )
  }

  if (request.status === 'fulfilled') {
    return <Note tone="ok">This request is fulfilled. Thank you to everyone who helped.</Note>
  }

  return (
    <Note tone="info">
      This request {request.status === 'cancelled' ? 'was cancelled.' : 'expired without being fulfilled.'}
    </Note>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-soft">{label}</dt>
      <dd className="text-[15px] font-bold">{value}</dd>
    </div>
  )
}

function BloodCircle({ label, type, filled }: { label: string; type: string; filled?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className={cn(
          'flex size-[88px] items-center justify-center rounded-full text-3xl font-extrabold nav:size-[104px] nav:text-4xl',
          filled ? '[view-transition-name:request-tile] bg-white text-brand' : 'border-2 border-white',
        )}
      >
        {type}
      </div>
      <span className="text-sm font-semibold">{label}</span>
    </div>
  )
}

function HeroStat({ value, label, bordered, accent }: { value: number; label: string; bordered?: boolean; accent?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-0.5', bordered && 'border-x border-white/20')}>
      <span className={cn('text-[26px] font-extrabold', accent && 'text-[#ffd25e]')}>{value}</span>
      <span className="text-[13px] text-[#ffe3e5]">{label}</span>
    </div>
  )
}
