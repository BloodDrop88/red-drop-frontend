import type { RequestStatus } from '../../types'
import { cn } from '../../lib/format'

// design-system.md § Status tags.
const STYLES: Record<RequestStatus, string> = {
  pending: 'bg-warning-tint text-warning',
  verified: 'bg-green-tint text-green',
  responding: 'bg-green-tint text-green',
  fulfilled: 'bg-green-tint text-green',
  rejected: 'bg-brand-tint text-brand-dark',
  cancelled: 'bg-neutral-tint text-soft',
  expired: 'bg-neutral-tint text-soft',
}

const LABELS: Record<RequestStatus, string> = {
  pending: 'Pending review',
  verified: 'Open',
  responding: 'Open',
  fulfilled: 'Fulfilled',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
}

export function StatusTag({ status }: { status: RequestStatus }) {
  return (
    <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold', STYLES[status])}>
      {LABELS[status]}
    </span>
  )
}
