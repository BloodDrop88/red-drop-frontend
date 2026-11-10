import type { BloodType } from '../../types'
import { cn } from '../../lib/format'

interface Props {
  bloodType: BloodType
  // Brand tint for urgent/critical requests, neutral otherwise.
  tone?: 'brand' | 'neutral'
}

export function BloodTypeAvatar({ bloodType, tone = 'brand' }: Props) {
  return (
    <span
      data-tile
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold',
        tone === 'brand' ? 'bg-brand-tint text-brand' : 'bg-neutral-tint text-ink',
      )}
    >
      {bloodType}
    </span>
  )
}
