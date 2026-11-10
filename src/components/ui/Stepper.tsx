interface Props {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
}

export function Stepper({ value, onChange, min = 1, max = 20, label }: Props) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        aria-label={`Fewer ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-xl leading-none text-ink transition active:scale-95 disabled:opacity-40"
      >
        &minus;
      </button>
      <output aria-live="polite" className="min-w-5 text-center text-lg font-extrabold">
        {value}
      </output>
      <button
        type="button"
        aria-label={`More ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-xl leading-none text-ink transition active:scale-95 disabled:opacity-40"
      >
        +
      </button>
    </div>
  )
}
