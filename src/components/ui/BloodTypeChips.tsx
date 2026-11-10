import { BLOOD_TYPES, type BloodType } from '../../types'
import { cn } from '../../lib/format'

// design-system.md: "blood-type chips (4 columns)".
export function BloodTypeChips({
  value,
  onChange,
  label = 'Blood type needed',
}: {
  value: BloodType | null
  onChange: (value: BloodType) => void
  label?: string
}) {
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label={label}>
      {BLOOD_TYPES.map((bt) => (
        <button
          key={bt}
          type="button"
          aria-pressed={value === bt}
          onClick={() => onChange(bt)}
          className={cn(
            'min-h-12 rounded-2xl py-2.5 text-center text-[15px] font-extrabold transition active:scale-[0.97]',
            value === bt ? 'bg-brand text-white shadow-[0_8px_18px_rgb(184_50_63/0.28)]' : 'bg-background text-ink hover:bg-neutral-tint',
          )}
        >
          {bt}
        </button>
      ))}
    </div>
  )
}
