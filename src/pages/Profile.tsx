import { Link, useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Note } from '../components/ui/Note'
import { Toggle } from '../components/ui/Toggle'
import { TelegramCard } from '../components/telegram/TelegramCard'
import {
  IconBuilding,
  IconChevronRight,
  IconClipboard,
  IconEdit,
  IconLogOut,
  IconUser,
} from '../components/icons'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { formatDate } from '../lib/format'


export default function Profile() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const rawDonor = useDonorStore((s) => s.profile)
  const setAvailable = useDonorStore((s) => s.setAvailable)
  const availabilityError = useDonorStore((s) => s.availabilityError)

  if (!user) return null

  // Admins verify users and requests — they aren't donors, regardless of
  // what the shared donor mock says, so hide every donor-facing section.
  const isAdmin = user.role === 'admin'
  const donor = isAdmin ? null : rawDonor
  const membership = user.memberships[0]
  const lastDonation = donor?.lastDonation ? formatDate(new Date(donor.lastDonation)) : 'None yet'

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-7 pb-24 nav:max-w-none nav:px-8 nav:pt-8 nav:pb-12">
      <h1 className="font-display text-[22px] font-semibold nav:text-2xl">Profile</h1>

      <div className="flex flex-col gap-5 nav:grid nav:grid-cols-2 nav:items-start nav:gap-6">
      <div className="flex flex-col gap-5">

      <div className="flex flex-col items-center gap-2">
        <span className="flex size-[72px] items-center justify-center rounded-full bg-brand-tint font-display text-2xl font-bold text-brand">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="font-display text-[17px] font-semibold">{user.name}</span>
        <div className="flex flex-wrap justify-center gap-1.5">
          {donor && (
            <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand">
              {donor.bloodType} donor
            </span>
          )}
          {membership && (
            <span
              className={
                membership.status === 'active'
                  ? 'rounded-full bg-green-tint px-2.5 py-1 text-xs font-semibold text-green'
                  : 'rounded-full bg-warning-tint px-2.5 py-1 text-xs font-semibold text-warning'
              }
            >
              {membership.status === 'active' ? 'Staff, ' : 'Pending: '}
              {membership.orgName}
            </span>
          )}
        </div>
      </div>

      {donor && (
        <div className="flex gap-2.5">
          <Card className="flex-1 py-3 text-center">
            <div className="font-display text-[17px] font-bold">{donor.donations}</div>
            <div className="mt-0.5 text-[11px] text-soft">Donations</div>
          </Card>
          <Card className="flex-1 py-3 text-center">
            <div className="font-display text-[17px] font-bold">{donor.livesImpacted}</div>
            <div className="mt-0.5 text-[11px] text-soft">Lives impacted</div>
          </Card>
          <Card className="flex-1 py-3 text-center">
            <div className="font-display text-sm font-bold">{lastDonation}</div>
            <div className="mt-0.5 text-[11px] text-soft">Last donation</div>
          </Card>
        </div>
      )}

      {donor && (
        <Card className="flex items-center justify-between px-4 py-3.5">
          <span className="text-sm font-semibold">Available to donate</span>
          <Toggle checked={donor.availableToDonate} onChange={setAvailable} label="Available to donate" />
        </Card>
      )}
      {availabilityError && <Note tone="warn">{availabilityError}</Note>}

      {user.lastDecline && (
        <Note tone="warn">
          {user.lastDecline.kind === 'registration'
            ? `The registration of ${user.lastDecline.organizationName} was declined: ${user.lastDecline.reason ?? 'no reason given.'}`
            : `Your request to join ${user.lastDecline.organizationName} was declined.`}
        </Note>
      )}
      </div>

      <div className="flex flex-col gap-5">
      {/* Not only donors: requesters, staff and admins get messages on Telegram too. */}
      <TelegramCard />

      <Card className="flex flex-col overflow-hidden py-0!">
        <Link to="/profile/account" className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <IconUser size={18} />
          <span className="flex-1 text-sm font-medium">Account settings</span>
          <IconChevronRight size={16} className="text-muted" />
        </Link>
        {!isAdmin && (
          <Link to={donor ? '/profile/edit' : '/onboarding/donor'} className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <IconEdit size={18} />
            <span className="flex-1 text-sm font-medium">{donor ? 'Edit donor profile' : 'Become a donor'}</span>
            <IconChevronRight size={16} className="text-muted" />
          </Link>
        )}
        {!isAdmin && (
          <Link to="/activity" className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <IconClipboard size={18} />
            <span className="flex-1 text-sm font-medium">My activity</span>
            <IconChevronRight size={16} className="text-muted" />
          </Link>
        )}
        {isAdmin ? null : membership ? (
          <Link to="/profile/organization" className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <IconBuilding size={18} />
            <span className="flex-1 text-sm font-medium">
              {membership.orgName}, {membership.position}
            </span>
            {membership.status === 'pending' && (
              <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-semibold text-warning">
                Pending
              </span>
            )}
            <IconChevronRight size={16} className="text-muted" />
          </Link>
        ) : (
          <Link to="/onboarding/organization" className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <IconBuilding size={18} />
            <span className="flex-1 text-sm font-medium">Join an organization</span>
            <IconChevronRight size={16} className="text-muted" />
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
          className="flex items-center gap-3 px-4 py-3.5 text-left text-brand"
        >
          <IconLogOut size={18} />
          <span className="flex-1 text-sm font-medium">Log out</span>
        </button>
      </Card>
      </div>
      </div>
    </main>
  )
}
