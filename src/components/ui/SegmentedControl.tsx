import { cn } from '../../lib/format'

interface Props<T extends string> {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
}

export function SegmentedControl<T extends string>({ options, value, onChange, ...props }: Props<T>) {
  return (
    <div role="group" aria-label={props['aria-label']} className="flex gap-1 rounded-[18px] bg-background p-[5px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-11 flex-1 rounded-[14px] px-5 py-2.5 text-sm font-bold transition',
            value === o.value ? 'bg-surface text-ink shadow-[0_2px_8px_rgb(31_27_27/0.08)]' : 'text-soft',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
