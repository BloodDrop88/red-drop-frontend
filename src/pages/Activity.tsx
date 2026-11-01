import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import * as responsesApi from '../api/responses'
import type { ApiMyResponse } from '../api/responses'
import type { WalkInStatus } from '../api/bloodBanks'
import { IconChevronLeft } from '../components/icons'
import { BloodTypeAvatar } from '../components/ui/BloodTypeAvatar'
import { Note } from '../components/ui/Note'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { StatusTag } from '../components/ui/StatusTag'
import { cn, timeAgo } from '../lib/format'
import { useDonorStore } from '../stores/donorStore'
import { useRequestStore } from '../stores/requestStore'
import { useResponseStore } from '../stores/responseStore'
import { useWalkInStore } from '../stores/walkInStore'
import type { ResponseStatus } from '../types'

type Tab = 'requests' | 'responses'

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

function Tag({ tag }: { tag: { label: string; className: string } }) {
  return <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold', tag.className)}>{tag.label}</span>
}

function Empty({ title, body, to, action }: { title: string; body: string; to: string; action: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-xs text-soft">{body}</p>
      <Link to={to} className="mt-1 rounded-[10px] bg-brand px-4 py-2 text-[13px] font-semibold text-white">
        {action}
      </Link>
    </div>
  )
}

export default function Activity() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const donor = useDonorStore((s) => s.profile)
  const requests = useRequestStore((s) => s.requests)
  const fetchMine = useRequestStore((s) => s.fetchMine)
  const withdraw = useResponseStore((s) => s.withdraw)
  const walkIns = useWalkInStore((s) => s.mine)
  const fetchWalkIns = useWalkInStore((s) => s.fetchMine)
  const [responses, setResponses] = useState<ApiMyResponse[]>([])
  const [error, setError] = useState<string | null>(null)

  // Only donors have the second tab.
  const tab: Tab = donor && params.get('tab') === 'responses' ? 'responses' : 'requests'
  const mine = requests.filter((r) => r.isMine).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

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

  const finishedWalkIns = walkIns.filter((w) => w.status !== 'cancelled')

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
        <h1 className="font-display text-lg font-semibold">My activity</h1>
      </div>

      {donor && (
        <SegmentedControl
          aria-label="Requests or responses"
          value={tab}
          onChange={(value) => setParams(value === 'responses' ? { tab: 'responses' } : {}, { replace: true })}
          options={[
            { value: 'requests', label: `My requests (${mine.length})` },
            { value: 'responses', label: `My responses (${responses.length})` },
          ]}
        />
      )}

      {error && <Note tone="bad">{error}</Note>}

      {tab === 'requests' &&
        (mine.length === 0 ? (
          <Empty title="No requests yet" body="Requests you send will appear here with their progress." to="/requests/new" action="Request blood" />
        ) : (
          <div className="flex flex-col gap-2.5">
            {mine.map((r) => (
              <Link key={r.id} to={`/requests/${r.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <BloodTypeAvatar bloodType={r.bloodType} tone={r.urgency === 'normal' ? 'neutral' : 'brand'} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{r.hospital}</div>
                  <div className="mt-0.5 text-xs text-soft">
                    {r.units} unit{r.units > 1 ? 's' : ''}, posted {timeAgo(r.createdAt)}
                  </div>
                </div>
                <StatusTag status={r.status} />
              </Link>
            ))}
          </div>
        ))}

      {tab === 'responses' && (
        <>
          {responses.length === 0 ? (
            <Empty
              title="No responses yet"
              body="When you respond to a request, it shows up here so you can find the hospital details again."
              to="/requests"
              action="Browse requests"
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {responses.map((r) => (
                <article key={r.id} className="rounded-2xl border border-line bg-surface p-3.5">
                  <div className="flex items-center gap-3">
                    <BloodTypeAvatar bloodType={r.request.bloodType} tone={r.request.urgency === 'normal' ? 'neutral' : 'brand'} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/requests/${r.requestId}`} className="text-sm font-semibold">
                        {r.request.hospital.name}
                      </Link>
                      <div className="mt-0.5 text-xs text-soft">Responded {timeAgo(r.respondedAt)}</div>
                    </div>
                    <Tag tag={RESPONSE_TAG[r.status]} />
                  </div>
                  {r.status === 'awaiting' && (
                    <div className="mt-3 flex gap-2.5">
                      <Link to={`/requests/${r.requestId}`} className="flex-1 rounded-xl border border-line py-2.5 text-center text-[13px] font-semibold">
                        Where to go
                      </Link>
                      <button
                        type="button"
                        onClick={() => withdrawResponse(r)}
                        className="flex-1 rounded-xl border border-line py-2.5 text-[13px] font-semibold"
                      >
                        Withdraw
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {finishedWalkIns.length > 0 && (
            <section>
              <h2 className="mb-2.5 text-[15px] font-semibold">Walk-ins</h2>
              <div className="flex flex-col gap-2.5">
                {finishedWalkIns.map((w) => (
                  <Link key={w.id} to={`/walk-in/${w.bloodBankId}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{w.bloodBankName}</div>
                      <div className="mt-0.5 text-xs text-soft">Started {timeAgo(w.goingAt)}</div>
                    </div>
                    <Tag tag={WALK_IN_TAG[w.status]} />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  )
}
