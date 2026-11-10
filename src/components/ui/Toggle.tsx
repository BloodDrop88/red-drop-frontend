import { cn } from '../../lib/format'

interface Props {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

export function Toggle({ checked, onChange, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-8 w-[52px] shrink-0 rounded-2xl transition-colors',
        checked ? 'bg-brand' : 'bg-[#d9d2d0]',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-[left] duration-300',
          checked ? 'left-[23px]' : 'left-[3px]',
        )}
      />
    </button>
  )
}
