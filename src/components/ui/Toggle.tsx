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
        'relative h-[27px] w-[46px] shrink-0 rounded-[14px] transition-colors',
        checked ? 'bg-brand' : 'bg-muted',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-[21px] rounded-full bg-white transition-[left]',
          checked ? 'left-[22px]' : 'left-[3px]',
        )}
      />
    </button>
  )
}
