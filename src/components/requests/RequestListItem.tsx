import { Link } from '../../lib/links'
import { markTile } from '../../lib/transitions'
import { cn, formatDistance, timeAgo } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { BloodTypeAvatar } from '../ui/BloodTypeAvatar'
import { UrgencyBadge } from '../ui/UrgencyBadge'

// Compact row used in Home's "More requests".
export function RequestListItem({ request, className }: { request: BloodRequest; className?: string }) {
  const meta = [formatDistance(request.distanceKm), timeAgo(request.createdAt)].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/requests/${request.id}`}
      onClick={markTile}
      className={cn(
        'flex items-center gap-3 rounded-[20px] glass px-4 py-3.5  transition active:scale-[0.98]',
        className,
      )}
    >
      <BloodTypeAvatar bloodType={request.bloodType} tone={request.urgency === 'normal' ? 'neutral' : 'brand'} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold">{request.hospital}</div>
        <div className="mt-0.5 text-xs text-soft">{meta}</div>
      </div>
      <UrgencyBadge urgency={request.urgency} />
    </Link>
  )
}
