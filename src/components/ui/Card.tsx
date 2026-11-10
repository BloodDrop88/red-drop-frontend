import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/format'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-3xl glass', className)}
      {...props}
    />
  )
}
