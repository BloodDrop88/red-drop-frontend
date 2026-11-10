import { cn, formatTime } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { IconCheck, IconX } from '../icons'

const STEPS = [
  { label: 'Request sent', note: 'Your request reached Red Drop' },
  { label: 'Hospital slip in review', note: 'An admin checks the document' },
  { label: 'Verified', note: 'Compatible donors are alerted' },
  { label: 'Donors confirming', note: 'Confirmed donors will contact the requester' },
  { label: 'Fulfilled', note: 'All units received' },
] as const

// Done steps green + check, the current step brand red with a pulse, later steps empty. A stopped
// request shows a red cross at the step it stopped, labelled Cancelled/Expired/Rejected.
const STAGE_INDEX = { pending: 1, verified: 2, responding: 3 } as const

function stepIndex({ status, reachedStage }: BloodRequest) {
  switch (status) {
    case 'pending':
      return 1
    case 'verified':
      return 2
    case 'responding':
      return 3
    case 'fulfilled':
      return 4
    case 'rejected':
      return 1
    case 'cancelled':
    case 'expired':
      return reachedStage ? STAGE_INDEX[reachedStage] : 3
  }
}

const STOPPED_LABEL: Partial<Record<BloodRequest['status'], string>> = {
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
}

export function RequestTimeline({ request }: { request: BloodRequest }) {
  const current = stepIndex(request)
  const stopped = STOPPED_LABEL[request.status]
  // Fulfilled is a terminal success, not "in progress at step 4" — its own
  // step is done (green check), not the current red dot.
  const fulfilled = request.status === 'fulfilled'

  return (
    <ol className="flex flex-col">
      {STEPS.map((step, i) => {
        const isStopped = !!stopped && i === current
        const done = i < current || (fulfilled && i === current)
        const isCurrent = i === current && !isStopped && !done
        const last = i === STEPS.length - 1
        // The line below a step is green once the step after it has been reached.
        const lineDone = i < current || (fulfilled && i < STEPS.length)

        return (
          <li key={step.label} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              {isStopped ? (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-dark text-white">
                  <IconX size={14} strokeWidth={3} />
                </span>
              ) : done ? (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-green-solid text-white">
                  <IconCheck size={14} strokeWidth={3} />
                </span>
              ) : isCurrent ? (
                <span className="flex size-7 shrink-0 animate-pulse items-center justify-center rounded-full border-2 border-brand">
                  <span className="size-3 rounded-full bg-brand" />
                </span>
              ) : (
                <span className="size-7 shrink-0 rounded-full border-2 border-line bg-surface" />
              )}
              {!last && <span className={cn('min-h-5 w-0.5 flex-1', lineDone ? 'bg-green' : 'bg-line')} />}
            </div>
            <div className={cn('flex flex-col gap-0.5', !last && 'pb-4')}>
              <span className={cn('text-[15px] font-bold', i > current && !isStopped && 'text-soft')}>
                {isStopped ? stopped : step.label}
              </span>
              <span className="text-[13px] text-soft">
                {i === 0 ? formatTime(request.createdAt) : isStopped ? 'The request stopped here' : step.note}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
