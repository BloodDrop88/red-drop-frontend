import { Navigate, useNavigate } from 'react-router-dom'
import { IconBuilding, IconChevronLeft } from '../components/icons'
import { ORG_DIRECTORY } from '../mocks/data'
import { useAuthStore } from '../stores/authStore'
import { cn, formatDate } from '../lib/format'

export default function Organization() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const leaveOrg = useAuthStore((s) => s.leaveOrg)
  const membership = user?.memberships[0]

  if (!membership) {
    return <Navigate to="/profile" replace />
  }

  const info = ORG_DIRECTORY[membership.orgId]
  const active = membership.status === 'active'

  return (
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col gap-[22px] px-5 pt-7 pb-10">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <IconChevronLeft size={20} />
        </button>
        <h1 className="font-display text-lg font-semibold">Organization</h1>
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-neutral-tint text-ink">
          <IconBuilding size={30} />
        </span>
        <span className="font-display text-lg font-semibold">{membership.orgName}</span>
        {info && <span className="text-[13px] text-soft">{info.type}, Phnom Penh</span>}
        <span
          className={cn(
            'mt-0.5 rounded-full px-2.5 py-1 text-xs font-semibold',
            active ? 'bg-green-tint text-green' : 'bg-warning-tint text-warning',
          )}
        >
          {active ? 'Active member' : 'Pending approval'}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <Row label="Your role" value={membership.position} />
        <Row label="Member since" value={membership.memberSince ? formatDate(new Date(membership.memberSince)) : 'Just now'} />
        {info && (
          <>
            <Row label="Address" value={info.address} />
            <Row label="Contact" value={info.phone} last />
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          leaveOrg(membership.orgId)
          navigate('/profile', { replace: true })
        }}
        className="text-center text-[13px] font-semibold text-brand"
      >
        Leave organization
      </button>
    </main>
  )
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between px-4 py-3.5', !last && 'border-b border-line')}>
      <span className="text-[13px] text-soft">{label}</span>
      <span className="text-right text-sm font-semibold">{value}</span>
    </div>
  )
}
