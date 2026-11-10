import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/format'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  // Messages from the backend's `fields` for this input; only the first is shown.
  errors?: string[]
}

export function TextField({ id, label, errors, className, ...props }: Props) {
  const errorId = `${id}-error`
  return (
    <div>
      <label htmlFor={id} className="text-[13px] font-bold text-label">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={errors ? true : undefined}
        aria-describedby={errors ? errorId : undefined}
        className={cn(
          'mt-2 h-[52px] w-full rounded-2xl border bg-background px-4 text-[15px] text-ink placeholder:text-muted',
          'transition focus:border-brand focus:bg-surface focus:ring-4 focus:ring-brand/12 focus:outline-none',
          errors ? 'border-brand' : 'border-transparent',
          className,
        )}
        {...props}
      />
      {errors && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-brand">
          {errors[0]}
        </p>
      )}
    </div>
  )
}