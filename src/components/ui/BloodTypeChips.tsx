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
            'min-h-11 rounded-xl border-[1.5px] py-2.5 text-center text-sm font-semibold',
            value === bt ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink',
          )}
        >
          {bt}
        </button>
      ))}
    </div>
  )
}
