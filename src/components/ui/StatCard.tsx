import { IconChevronRight } from '../icons'
import { Link } from '../../lib/links'
import { cn } from '../../lib/format'

// A big-number card for the top of the admin and staff dashboards. `tone="brand"` is the red lead card.
// With `to` it is a link, with `action` it ends in a small call to action.
export function StatCard({
  to,
  tone,
  label,
  value,
  note,
  action,
  className: extra,
}: {
  to?: string
  tone?: 'brand'
  label: string
  value?: number
  note?: string
  action?: string
  className?: string
}) {
  const brand = tone === 'brand'
  const body = (
    <>
      <span className={cn('text-[13px] font-bold', brand ? 'text-white/90' : 'text-soft')}>{label}</span>
      <span className="text-4xl leading-none font-extrabold">{value ?? '–'}</span>
      {note && <span className={cn('text-xs leading-snug', brand ? 'text-[#ffe3e5]' : 'text-soft')}>{note}</span>}
      {action && (
        <span className="mt-1 flex items-center gap-1 text-[13px] font-extrabold">
          {action}
          <IconChevronRight size={14} strokeWidth={2.6} />
        </span>
      )}
    </>
  )
  const className = cn(
    'flex flex-col gap-2 rounded-3xl p-5 transition',
    brand ? 'bg-brand text-white shadow-[0_16px_32px_rgb(184_50_63/0.24)]' : 'tile',
    to && 'hover:-translate-y-0.5',
    extra,
  )
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
