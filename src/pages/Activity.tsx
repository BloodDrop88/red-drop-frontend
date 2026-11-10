import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link } from '../lib/links'
import * as responsesApi from '../api/responses'
import type { ApiMyResponse } from '../api/responses'
import type { WalkInStatus } from '../api/bloodBanks'
import { IconChevronRight } from '../components/icons'
import { FilterChips } from '../components/ui/FilterChips'
import { Note } from '../components/ui/Note'
import { StatusTag } from '../components/ui/StatusTag'
import { cn, timeAgo } from '../lib/format'
import { markTile } from '../lib/transitions'
import { useDonorStore } from '../stores/donorStore'
import { useRequestStore } from '../stores/requestStore'
import { useResponseStore } from '../stores/responseStore'
import { useWalkInStore } from '../stores/walkInStore'
import type { BloodRequest, ResponseStatus } from '../types'

type Filter = 'all' | 'donations' | 'requests'

const RESPONSE_TAG: Record<ResponseStatus, { label: string; className: string }> = {
  awaiting: { label: 'On the way', className: 'bg-warning-tint text-warning' },
  confirmed: { label: 'Received', className: 'bg-green-tint text-green' },
  withdrawn: { label: 'Withdrawn', className: 'bg-neutral-tint text-soft' },
  noshow: { label: 'Did not come', className: 'bg-brand-tint text-brand-dark' },
  void: { label: 'Closed', className: 'bg-neutral-tint text-soft' },
}

const WALK_IN_TAG: Record<WalkInStatus, { label: string; className: string }> = {
  going: { label: 'On the way', className: 'bg-warning-tint text-warning' },
  here: { label: 'At the desk', className: 'bg-warning-tint text-warning' },
  donated: { label: 'Donated', className: 'bg-green-tint text-green' },
  ineligible: { label: 'Not eligible', className: 'bg-neutral-tint text-soft' },
  noshow: { label: 'Did not come', className: 'bg-brand-tint text-brand-dark' },
  expired: { label: 'Expired', className: 'bg-neutral-tint text-soft' },
  cancelled: { label: 'Cancelled', className: 'bg-neutral-tint text-soft' },
}

const IN_PROGRESS = ['pending', 'verified', 'responding']
const rowClass = 'flex items-center gap-3.5 rounded-[22px] bg-background px-4 py-3.5'

function Tag({ tag }: { tag: { label: string; className: string } }) {
  return <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold', tag.className)}>{tag.label}</span>
}

// Month / day / year stacked in a small tile, as on the design.
function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso)
  return (
    <div className="flex w-14 flex-none flex-col items-center rounded-2xl bg-surface/60 py-2 text-center">
      <span className="text-[10px] font-extrabold tracking-wide text-brand uppercase">
        {d.toLocaleDateString(undefined, { month: 'short' })}
      </span>
      <span className="text-xl leading-tight font-extrabold">{d.getDate()}</span>
      <span className="text-[10px] text-soft">{d.getFullYear()}</span>
    </div>
  )
}

function BloodBadge({ type }: { type: string }) {
  return (
    <span data-tile className="flex size-12 flex-none items-center justify-center rounded-2xl bg-brand-tint text-base font-extrabold text-brand">
      {type}
    </span>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold text-brand">{title}</h2>
      {children}
    </section>
  )
}

export default function Activity() {
  const [params, setParams] = useSearchParams()
  const donor = useDonorStore((s) => s.profile)
  const requests = useRequestStore((s) => s.requests)
  const fetchMine = useRequestStore((s) => s.fetchMine)
  const withdraw = useResponseStore((s) => s.withdraw)
  const walkIns = useWalkInStore((s) => s.mine)
  const fetchWalkIns = useWalkInStore((s) => s.fetchMine)
  const [responses, setResponses] = useState<ApiMyResponse[]>([])
  const [error, setError] = useState<string | null>(null)

  // `tab=responses` is what older links (Home's History shortcut) still send.
  const tabParam = params.get('tab')
  const filter: Filter = tabParam === 'donations' || tabParam === 'responses' ? 'donations' : tabParam === 'requests' ? 'requests' : 'all'

  useEffect(() => {
    fetchMine().catch((err) => setError(err instanceof Error ? err.message : 'Could not load your requests.'))
  }, [fetchMine])

  useEffect(() => {
    if (!donor) return
    responsesApi
      .listMine()
      .then(setResponses)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load your responses.'))
    fetchWalkIns().catch(() => {})
  }, [!donor, fetchWalkIns]) // eslint-disable-line react-hooks/exhaustive-deps

  async function withdrawResponse(response: ApiMyResponse) {
    setError(null)
    try {
      await withdraw(response.id, response.requestId)
      setResponses(await responsesApi.listMine())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  const mine = requests.filter((r) => r.isMine).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const closed = mine.filter((r) => !IN_PROGRESS.includes(r.status))
  const onTheWay = responses.filter((r) => r.status === 'awaiting')
  const walkInsActive = walkIns.filter((w) => w.status === 'going' || w.status === 'here')
  const donations = [
    ...responses.filter((r) => r.status === 'confirmed').map((r) => ({
      id: `r-${r.id}`,
      date: r.respondedAt,
      title: r.request.hospital.name,
      type: r.request.bloodType as string,
      to: `/requests/${r.requestId}`,
    })),
    ...walkIns.filter((w) => w.status === 'donated').map((w) => ({
      id: `w-${w.id}`,
      date: w.goingAt,
      title: w.bloodBankName,
      type: donor?.bloodType as string | undefined,
      to: `/walk-in/${w.bloodBankId}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const donorsHelped = closed.reduce((sum, r) => sum + (r.unitsConfirmed ?? 0), 0)

  const showDonations = !!donor && filter !== 'requests'
  const showRequests = filter !== 'donations'

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-5 pb-6 nav:max-w-none nav:gap-6 nav:rounded-[32px] nav:p-8 nav:glass">
      <header className="flex flex-wrap items-end justify-between gap-4 nav:pr-14">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[22px] font-extrabold tracking-tight nav:text-3xl">History</h1>
          <p className="text-[13px] text-soft nav:max-w-md">
            Your past donations and closed requests. Open requests stay in{' '}
            <Link to="/requests" className="font-bold text-brand">
              Requests › Mine
            </Link>
            .
          </p>
        </div>
        {donor && (
          <FilterChips
            aria-label="Filter history"
            value={filter}
            onChange={(value) => setParams(value === 'all' ? {} : { tab: value }, { replace: true })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'donations', label: 'Donations' },
              { value: 'requests', label: 'Requests' },
            ]}
          />
        )}
      </header>

      {error && <Note tone="bad">{error}</Note>}

      <div className="grid grid-cols-3 gap-3">
        {donor && <Summary label="Donations" value={donations.length} />}
        <Summary label="Requests closed" value={closed.length} />
        <Summary label="Donors who helped you" value={donorsHelped} />
      </div>

      {(onTheWay.length > 0 || walkInsActive.length > 0) && filter !== 'requests' && (
        <Section title="In progress">
          <div className="flex flex-col gap-2.5">
            {onTheWay.map((r) => (
              <article key={r.id} className={cn(rowClass, 'flex-wrap')}>
                <BloodBadge type={r.request.bloodType} />
                <div className="min-w-0 flex-1">
                  <Link to={`/requests/${r.requestId}`} className="text-[15px] font-bold">
                    {r.request.hospital.name}
                  </Link>
                  <div className="mt-0.5 text-[13px] text-soft">Responded {timeAgo(r.respondedAt)}</div>
                </div>
                <Tag tag={RESPONSE_TAG[r.status]} />
                <div className="flex w-full gap-2 nav:w-auto">
                  <Link
                    to={`/requests/${r.requestId}`}
                    className="flex-1 rounded-full bg-surface/60 px-4 py-2.5 text-center text-[13px] font-bold"
                  >
                    Where to go
                  </Link>
                  <button
                    type="button"
                    onClick={() => withdrawResponse(r)}
                    className="flex-1 rounded-full bg-neutral-tint px-4 py-2.5 text-[13px] font-bold"
                  >
                    Withdraw
                  </button>
                </div>
              </article>
            ))}
            {walkInsActive.map((w) => (
              <Link key={w.id} to={`/walk-in/${w.bloodBankId}`} className={rowClass}>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-bold">{w.bloodBankName}</div>
                  <div className="mt-0.5 text-[13px] text-soft">Walk-in · started {timeAgo(w.goingAt)}</div>
                </div>
                <Tag tag={WALK_IN_TAG[w.status]} />
              </Link>
            ))}
          </div>
        </Section>
      )}

      {showDonations && (
        <Section title="Donations">
          {donations.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-3xl bg-background px-5 py-8 text-center nav:flex-row nav:text-left">
              <img src="/mascot.png" alt="" className="h-[92px] w-[104px] object-contain" />
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-base font-bold">No donations yet</span>
                <span className="text-[13px] text-soft">
                  Each donation will appear here with the date, the place, and when you can donate again.
                </span>
              </div>
              <Link
                to="/blood-banks"
                className="flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)]"
              >
                Find a blood bank
                <IconChevronRight size={16} strokeWidth={2.4} />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {donations.map((d) => (
                <Link key={d.id} to={d.to} className={rowClass}>
                  <DateTile iso={d.date} />
                  {d.type && <BloodBadge type={d.type} />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-bold">{d.title}</div>
                    <div className="mt-0.5 text-[13px] text-soft">Donated {timeAgo(d.date)}</div>
                  </div>
                  <Tag tag={{ label: 'Donated', className: 'bg-green-tint text-green' }} />
                </Link>
              ))}
            </div>
          )}
        </Section>
      )}

      {showRequests && (
        <Section title="Closed requests">
          {closed.length === 0 ? (
            <p className="rounded-3xl bg-background px-5 py-8 text-center text-[13px] text-soft">
              No closed requests yet. Requests you send will land here once they are finished.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {closed.map((r) => (
                <ClosedRequest key={r.id} request={r} />
              ))}
            </div>
          )}
        </Section>
      )}
    </main>
  )
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-3xl bg-background px-4 py-4">
      <span className="text-xs leading-tight text-soft">{label}</span>
      <span className="text-2xl font-extrabold">{value}</span>
    </div>
  )
}

function ClosedRequest({ request: r }: { request: BloodRequest }) {
  const confirmed = r.unitsConfirmed ?? 0
  return (
    <article className={cn(rowClass, 'flex-wrap')}>
      <Link to={`/requests/${r.id}`} onClick={markTile} className="flex min-w-0 flex-1 basis-60 items-center gap-3.5">
        <DateTile iso={r.createdAt} />
        <BloodBadge type={r.bloodType} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold">{r.hospital}</div>
          <div className="mt-0.5 text-[13px] text-soft">
            {r.units} unit{r.units === 1 ? '' : 's'} · {confirmed} confirmed
          </div>
          <div className="mt-1.5 flex gap-1" aria-hidden="true">
            {Array.from({ length: Math.min(r.units, 8) }, (_, i) => (
              <span key={i} className={cn('h-1.5 w-6 rounded-sm', i < confirmed ? 'bg-green' : 'bg-line')} />
            ))}
          </div>
        </div>
      </Link>
      <StatusTag status={r.status} />
      <Link to="/requests/new" className="rounded-full bg-surface/60 px-4 py-2.5 text-[13px] font-bold">
        Request again
      </Link>
    </article>
  )
}
