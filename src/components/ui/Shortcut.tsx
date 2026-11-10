import type { ComponentType, ReactNode } from 'react'
import { Link } from '../../lib/links'

// A small icon tile used for quick actions (Home on phones, the staff Home). A link with `to`, otherwise a button.
export function Shortcut({
  to,
  icon: Icon,
  onClick,
  children,
}: {
  to?: string
  onClick?: () => void
  icon: ComponentType<{ size?: number }>
  children: ReactNode
}) {
  const className =
    'tile flex flex-col items-center gap-2 rounded-[20px] px-2 py-4 text-[13px] font-semibold text-ink transition active:scale-[0.97]'
  const content = (
    <>
      <span className="text-brand">
        <Icon size={22} />
      </span>
      {children}
    </>
  )
  return to ? (
    <Link to={to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  )
}
