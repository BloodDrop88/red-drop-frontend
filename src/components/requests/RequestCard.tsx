import { Link } from 'react-router-dom'
import { cn, formatDistance, timeAgo } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { BloodTypeAvatar } from '../ui/BloodTypeAvatar'
import { UrgencyBadge } from '../ui/UrgencyBadge'
import { IconClock } from '../icons'

// Full card used on the Requests feed (Requests.html) — richer than
// RequestListItem, which is the compact row used on Home.
export function RequestCard({
  request,
  canRespond,
  responded = false,
  className,
}: {
  request: BloodRequest
  canRespond: boolean
  // screens.md: cards show Respond, Responded or View.
  responded?: boolean
  className?: string
}) {
  return (
    <article className={cn('flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5', className)}>
      <div className="flex items-center gap-3">
        <BloodTypeAvatar bloodType={request.bloodType} tone={request.urgency === 'normal' ? 'neutral' : 'brand'} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{request.hospital}</div>
          <div className="mt-0.5 text-xs text-soft">
            {formatDistance(request.distanceKm) ?? 'Distance unknown'} away
          </div>
        </div>
        <UrgencyBadge urgency={request.urgency} />
      </div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs text-soft">
          <IconClock size={14} />
          {timeAgo(request.createdAt)}
        </span>
        <Link
          to={`/requests/${request.id}`}
          className={cn(
            'inline-flex min-h-11 items-center rounded-[10px] px-4.5 py-2 text-[13px] font-semibold',
            canRespond ? 'bg-brand text-white' : 'bg-neutral-tint text-ink',
          )}
        >
          {canRespond ? 'Respond' : responded ? 'Responded' : 'View'}
        </Link>
      </div>
    </article>
  )
}
