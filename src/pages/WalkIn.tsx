import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { getBloodBank, type ApiBloodBankDetail, type ApiWalkIn } from '../api/bloodBanks'
import { IconBuilding, IconChevronLeft, IconNav } from '../components/icons'
import { Note } from '../components/ui/Note'
import { isEligible, nextEligibleDate } from '../lib/blood'
import { formatDate } from '../lib/format'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { useWalkInStore } from '../stores/walkInStore'

// How long a finished walk-in stays on this page before it starts fresh.
const SHOW_RESULT_FOR_MS = 24 * 60 * 60 * 1000

const STEPS = [
  'Tap I am going. Your 24-hour window starts.',
  'Tap I am here when you arrive at the bank.',
  'Staff confirm your donation, and it counts.',
]

const NOT_COUNTED: Partial<Record<ApiWalkIn['status'], string>> = {
  ineligible: 'Staff marked you as not eligible today. Nothing was counted, and you can ask them why at the desk.',
  noshow: 'Staff marked this visit as not attended, so nothing was counted.',
  expired: 'The 24-hour window closed without a confirmation, so nothing was counted.',
}

export default function WalkIn() {
  const { bankId } = useParams<{ bankId: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const donor = useDonorStore((s) => s.profile)
  const mine = useWalkInStore((s) => s.mine)
  const fetchMine = useWalkInStore((s) => s.fetchMine)
  const start = useWalkInStore((s) => s.start)
  const arrive = useWalkInStore((s) => s.arrive)
  const cancel = useWalkInStore((s) => s.cancel)
  const [bank, setBank] = useState<ApiBloodBankDetail | null>(null)
  const [dismissedId, setDismissedId] = useState<string | null>(null)
  const [openedAt] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!bankId || isAdmin) return
    getBloodBank(bankId)
      .then(setBank)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load this blood bank.'))
    fetchMine().catch(() => {})
  }, [bankId, isAdmin, fetchMine])

  if (isAdmin) return <Navigate to="/" replace />

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  // The latest walk-in here, if it is under way or just finished. Start again clears a finished one.
  const latest = mine.find((w) => w.bloodBankId === bankId)
  const finishedRecently =
    !!latest?.resolvedAt &&
    latest.status !== 'cancelled' &&
    latest.id !== dismissedId &&
    openedAt - new Date(latest.resolvedAt).getTime() < SHOW_RESULT_FOR_MS
  const walkIn = latest && (!latest.resolvedAt || finishedRecently) ? latest : null

  const directions = bank && `https://www.google.com/maps/dir/?api=1&destination=${bank.lat},${bank.lng}`
  const backToBanks = (
    <Link to="/blood-banks" className="rounded-2xl border border-line py-3.5 text-center text-sm font-semibold">
      Back to blood banks
    </Link>
  )

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-[18px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Donate at this bank</h1>
      </div>

      {error && <Note tone="bad">{error}</Note>}

      {bank && (
        <>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-tint text-ink">
              <IconBuilding size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{bank.name}</div>
              <div className="mt-0.5 text-xs text-soft">
                {bank.address}. {bank.hours}
              </div>
            </div>
            {bank.partner && (
              <span className="shrink-0 rounded-lg bg-green-tint px-1.5 py-0.5 text-[11px] font-semibold text-green">
                On Red Drop
              </span>
            )}
          </div>

          {walkIn?.status === 'going' && (
            <>
              <Note tone="ok">Your 24-hour window is open. Tap I am here when you arrive.</Note>
              <a
                href={directions!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-line py-3.5 text-sm font-semibold"
              >
                <IconNav size={16} />
                Get directions
              </a>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => arrive(walkIn.id))}
                className="rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
              >
                I am here
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => cancel(walkIn.id))}
                className="text-center text-[13px] font-semibold text-brand"
              >
                Cancel this walk-in
              </button>
            </>
          )}

          {walkIn?.status === 'here' && (
            <Note tone="info">Staff at {bank.name} were messaged. Waiting for them to confirm. This page updates by itself.</Note>
          )}

          {walkIn?.status === 'donated' && (
            <>
              <div className="flex flex-col items-center gap-2 text-center">
                <img src="/logo.svg" alt="" className="h-20 w-auto" />
                <h2 className="font-display text-xl font-semibold">Donation confirmed</h2>
                <p className="text-sm text-soft">
                  Confirmed by {walkIn.resolvedBy ?? 'staff'}. Your stats are updated
                  {donor?.lastDonation ? ` and you are paused until ${formatDate(nextEligibleDate(donor.lastDonation)!)}` : ''}.
                </p>
              </div>
              {backToBanks}
            </>
          )}

          {walkIn && NOT_COUNTED[walkIn.status] && (
            <>
              <Note tone="warn">{NOT_COUNTED[walkIn.status]}</Note>
              <button
                type="button"
                onClick={() => setDismissedId(walkIn.id)}
                className="rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white"
              >
                Start again
              </button>
              {backToBanks}
            </>
          )}

          {!walkIn && !bank.partner && (
            <>
              <Note tone="info">This bank is not on Red Drop, so you can donate there but the visit is not counted.</Note>
              {backToBanks}
            </>
          )}

          {!walkIn && bank.partner && !donor && (
            <>
              <Note tone="info">Set up a donor profile to donate at a blood bank.</Note>
              <Link to="/onboarding/donor" className="rounded-2xl bg-brand py-4 text-center font-display text-[15px] font-semibold text-white">
                Set up donor profile
              </Link>
            </>
          )}

          {!walkIn && bank.partner && donor && !isEligible(donor.lastDonation) && (
            <>
              <Note tone="warn">You can donate again on {formatDate(nextEligibleDate(donor.lastDonation)!)}.</Note>
              {backToBanks}
            </>
          )}

          {!walkIn && bank.partner && donor && isEligible(donor.lastDonation) && (
            <>
              {bank.matchingRequest && (
                <div className="flex flex-col gap-2.5 rounded-2xl border border-brand bg-surface p-4">
                  <p className="text-sm font-semibold">An open request here needs your blood type</p>
                  <p className="text-xs text-soft">
                    {bank.matchingRequest.bloodType}, {bank.matchingRequest.unitsNeeded} unit
                    {bank.matchingRequest.unitsNeeded > 1 ? 's' : ''} needed. Donating for it helps a specific patient.
                  </p>
                  <Link
                    to={`/requests/${bank.matchingRequest.id}`}
                    className="self-start rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    Donate for that request
                  </Link>
                </div>
              )}
              <div className="rounded-2xl border border-line bg-surface p-4">
                <h2 className="mb-3 text-sm font-semibold">How a walk-in works</h2>
                <ol className="flex flex-col gap-3">
                  {STEPS.map((step, index) => (
                    <li key={step} className="flex items-start gap-3 text-[13px]">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-tint font-display text-xs font-bold text-brand">
                        {index + 1}
                      </span>
                      <span className="pt-1">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => start(bank.id))}
                className="rounded-2xl bg-brand py-4 font-display text-[15px] font-semibold text-white disabled:opacity-60"
              >
                I am going
              </button>
              {bank.matchingRequest && (
                <p className="-mt-2 text-center text-xs text-soft">Prefer a plain walk-in? Tap I am going and skip the request.</p>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}
