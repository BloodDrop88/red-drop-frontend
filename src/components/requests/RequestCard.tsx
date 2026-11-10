import { Link } from '../../lib/links'
import { markTile } from '../../lib/transitions'
import { cn, formatDistance, timeAgo } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { UrgencyBadge } from '../ui/UrgencyBadge'

// Full card used on the Requests feed — richer than RequestListItem, the compact row on Home.
export function RequestCard({
  request,
  canRespond,
  responded = false,
  className,
}: {
  request: BloodRequest
  canRespond: boolean
  // Cards show Respond, Responded or View.
  responded?: boolean
  className?: string
}) {
  const distance = formatDistance(request.distanceKm)
  return (
    <article
      data-row
      className={cn(
        'flex items-center gap-3 rounded-[22px] glass-sm px-4 py-3.5',
        className,
      )}
    >
      <span
        data-tile
        className={cn(
          'flex size-12 flex-none items-center justify-center rounded-2xl text-base font-extrabold',
          request.urgency === 'normal' ? 'bg-neutral-tint text-ink' : 'bg-brand-tint text-brand',
        )}
      >
        {request.bloodType}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-bold">{request.hospital}</div>
        <div className="mt-0.5 text-[13px] text-soft">
          {distance ? `${distance} away` : 'Distance unknown'} · {timeAgo(request.createdAt)}
        </div>
        <div className="mt-1.5">
          <UrgencyBadge urgency={request.urgency} />
        </div>
      </div>
      <Link
        to={`/requests/${request.id}`}
        onClick={markTile}
        className={cn(
          'inline-flex h-11 flex-none items-center rounded-full px-5 text-[13px] font-bold transition active:scale-[0.97]',
          canRespond ? 'bg-brand text-white shadow-[0_8px_18px_rgb(184_50_63/0.25)]' : 'bg-neutral-tint text-ink',
        )}
      >
        {canRespond ? 'Respond' : responded ? 'Responded' : 'View'}
      </Link>
    </article>
  )
}
