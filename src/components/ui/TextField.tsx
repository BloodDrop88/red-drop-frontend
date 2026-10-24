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
      <label htmlFor={id} className="text-[13px] font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={errors ? true : undefined}
        aria-describedby={errors ? errorId : undefined}
        className={cn(
          'mt-2 w-full rounded-[14px] border bg-surface p-3.5 text-sm text-ink placeholder:text-muted',
          errors ? 'border-brand' : 'border-line',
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