import { cn } from '../../lib/format'

interface Props<T extends string> {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
}

export function SegmentedControl<T extends string>({ options, value, onChange, ...props }: Props<T>) {
  return (
    <div
      role="group"
      aria-label={props['aria-label']}
      className="flex gap-1 rounded-xl bg-neutral-tint p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-10 flex-1 rounded-lg py-2.5 text-[13px] font-semibold',
            value === o.value ? 'bg-surface text-ink' : 'text-soft',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
