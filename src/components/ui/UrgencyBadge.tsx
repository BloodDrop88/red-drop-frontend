import type { Urgency } from '../../types'
import { cn } from '../../lib/format'

const styles: Record<Urgency, string> = {
  normal: 'bg-neutral-tint text-soft',
  urgent: 'bg-brand-tint text-brand',
  critical: 'bg-brand-dark text-white',
}

const labels: Record<Urgency, string> = {
  normal: 'Normal',
  urgent: 'Urgent',
  critical: 'Critical',
}

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return (
    <span className={cn('shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold', styles[urgency])}>
      {labels[urgency]}
    </span>
  )
}
