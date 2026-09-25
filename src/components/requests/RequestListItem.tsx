import { Link } from 'react-router-dom'
import { cn, formatDistance, timeAgo } from '../../lib/format'
import type { BloodRequest } from '../../types'
import { BloodTypeAvatar } from '../ui/BloodTypeAvatar'
import { UrgencyBadge } from '../ui/UrgencyBadge'

// Compact row used in Home's "Nearby requests".
export function RequestListItem({ request, className }: { request: BloodRequest; className?: string }) {
  const meta = [formatDistance(request.distanceKm), timeAgo(request.createdAt)].filter(Boolean).join(' · ')

  return (
    <Link
      to={`/requests/${request.id}`}
      className={cn('flex items-center gap-3 rounded-[14px] border border-line px-3.5 py-3', className)}
    >
      <BloodTypeAvatar bloodType={request.bloodType} tone={request.urgency === 'normal' ? 'neutral' : 'brand'} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{request.hospital}</div>
        <div className="mt-0.5 text-xs text-soft">{meta}</div>
      </div>
      <UrgencyBadge urgency={request.urgency} />
    </Link>
  )
}
