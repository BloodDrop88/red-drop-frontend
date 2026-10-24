import { formatTime } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { cn } from '../../lib/format'
import { IconCheck, IconX } from '../icons'

const STEPS = ['Submitted', 'In review', 'Verified', 'Responding', 'Fulfilled'] as const

// design-system.md § Timeline: 5 steps, done steps green+check, current step
// brand red, later steps empty. A stopped request shows a red cross at the
// step it stopped, labelled Cancelled/Expired/Rejected instead of continuing.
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
    <div>
      <div className="relative">
        <div className="absolute top-[9px] right-2.5 left-2.5 h-0.5 bg-line" />
        <div className="relative flex justify-between">
          {STEPS.map((_, i) => {
            const isStopped = stopped && i === current
            const done = i < current || (fulfilled && i === current)
            if (isStopped) {
              return (
                <span
                  key={i}
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-dark text-white"
                >
                  <IconX size={11} strokeWidth={3} />
                </span>
              )
            }
            if (done) {
              return (
                <span
                  key={i}
                  className="flex size-5 shrink-0 items-center justify-center rounded-full bg-green text-white"
                >
                  <IconCheck size={11} strokeWidth={3} />
                </span>
              )
            }
            if (i === current) {
              return <span key={i} className="size-5 shrink-0 rounded-full bg-brand" />
            }
            return <span key={i} className="size-5 shrink-0 rounded-full border-2 border-line bg-surface" />
          })}
        </div>
      </div>
      <div className="mt-2.5 flex justify-between">
        {STEPS.map((label, i) => (
          <div key={label} className={cn('w-14 text-[11px] font-semibold', i === 4 && 'text-right')}>
            <div className={i > current && !stopped ? 'text-soft' : undefined}>
              {stopped && i === current ? stopped : label}
            </div>
            {i === 0 && <div className="mt-0.5 text-[10px] font-normal text-soft">{formatTime(request.createdAt)}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
