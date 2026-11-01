import { cn } from '../../lib/format'

// Horizontally scrollable filter pills (Requests, Blood banks).
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] nav:mx-0 nav:px-0">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-10 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap',
            value === o.value ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
