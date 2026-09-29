import type { ReactNode } from 'react'
import { cn } from '../../lib/format'
import { IconCheck, IconClock, IconInfo, IconX } from '../icons'

type Tone = 'info' | 'ok' | 'warn' | 'bad'

const STYLES: Record<Tone, string> = {
  info: 'bg-neutral-tint text-ink',
  ok: 'bg-green-tint text-green',
  warn: 'bg-warning-tint text-warning',
  bad: 'bg-brand-tint text-brand-dark',
}

const ICONS: Record<Tone, typeof IconInfo> = {
  info: IconInfo,
  ok: IconCheck,
  warn: IconClock,
  bad: IconX,
}

export function Note({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  const Icon = ICONS[tone]
  return (
    <div className={cn('flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-[13px]', STYLES[tone])}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  )
}
