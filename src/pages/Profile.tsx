import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Link } from '../lib/links'
import { Card } from '../components/ui/Card'
import { Note } from '../components/ui/Note'
import { Toggle } from '../components/ui/Toggle'
import { TelegramCard } from '../components/telegram/TelegramCard'
import { LocationReminder } from '../components/donor/LocationReminder'
import {
  IconBuilding,
  IconCheck,
  IconChevronRight,
  IconClipboard,
  IconClock,
  IconDrop,
  IconEdit,
  IconLogOut,
  IconUser,
} from '../components/icons'
import { useAuthStore } from '../stores/authStore'
import { useDonorStore } from '../stores/donorStore'
import { useThemeStore, type ThemeChoice } from '../stores/themeStore'
import { isEligible, nextEligibleDate } from '../lib/blood'
import { cn, formatDate } from '../lib/format'

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match device' },
]

export default function Profile() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const rawDonor = useDonorStore((s) => s.profile)
  const setAvailable = useDonorStore((s) => s.setAvailable)
  const availabilityError = useDonorStore((s) => s.availabilityError)
  const theme = useThemeStore((s) => s.choice)
  const setTheme = useThemeStore((s) => s.setChoice)

  if (!user) return null

  // Admins verify users and requests — they aren't donors, regardless of
  // what the shared donor mock says, so hide every donor-facing section.
  const isAdmin = user.role === 'admin'
  const donor = isAdmin ? null : rawDonor
  const membership = user.memberships[0]
  const lastDonation = donor?.lastDonation ? formatDate(new Date(donor.lastDonation)) : 'None yet'
  const eligible = donor ? isEligible(donor.lastDonation) : false
  const nextDate = donor && !eligible ? nextEligibleDate(donor.lastDonation) : null

  return (
    <main className="rd-stagger mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-5 px-5 pt-5 pb-6 nav:grid nav:max-w-none nav:grid-cols-[minmax(260px,320px)_1fr] nav:items-start nav:gap-6 nav:px-0 nav:pt-0 nav:pb-0">
      {/* Identity */}
      <aside className="rd-stagger flex flex-col gap-4">
        <Card className="flex flex-col items-center gap-2 rounded-[28px] px-6 pt-7 pb-6">
          <span className="flex size-[84px] items-center justify-center rounded-full border-[3px] border-brand-tint bg-brand-tint text-3xl font-extrabold text-brand">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <h1 className="mt-1.5 text-lg font-extrabold">{user.name}</h1>
          {donor && <span className="text-[13px] text-soft">{donor.location}</span>}
          <div className="flex flex-wrap justify-center gap-1.5">
            {donor && (
              <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand">
                {donor.bloodType} donor
              </span>
            )}
            {membership && (
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 text-xs font-bold',
                  membership.status === 'active' ? 'bg-green-tint text-green' : 'bg-warning-tint text-warning',
                )}
              >
                {membership.status === 'active' ? 'Staff, ' : 'Pending: '}
                {membership.orgName}
              </span>
            )}
          </div>
          {donor && (
            <div className="mt-4 grid w-full grid-cols-3 gap-2 text-center">
              <Stat value={String(donor.donations)} label="Donations" />
              <Stat value={String(donor.livesImpacted)} label="Lives impacted" />
              <Stat value={lastDonation} label="Last donation" small />
            </div>
          )}
        </Card>

        {user.lastDecline && (
          <Note tone="warn">
            {user.lastDecline.kind === 'registration'
              ? `The registration of ${user.lastDecline.organizationName} was declined: ${user.lastDecline.reason ?? 'no reason given.'}`
              : `Your request to join ${user.lastDecline.organizationName} was declined.`}
          </Note>
        )}

        <Card className="flex flex-col overflow-hidden rounded-3xl py-0!">
          <MenuLink to="/profile/account" icon={<IconUser size={18} />}>
            Account settings
          </MenuLink>
          {!isAdmin && (
            <MenuLink to={donor ? '/profile/edit' : '/onboarding/donor'} icon={<IconEdit size={18} />}>
              {donor ? 'Edit donor profile' : 'Become a donor'}
            </MenuLink>
          )}
          {!isAdmin && (
            <MenuLink to="/activity" icon={<IconClipboard size={18} />}>
              My activity
            </MenuLink>
          )}
          {isAdmin ? null : membership ? (
            <MenuLink
              to="/profile/organization"
              icon={<IconBuilding size={18} />}
              badge={membership.status === 'pending' ? 'Pending' : undefined}
            >
              {membership.orgName}, {membership.position}
            </MenuLink>
          ) : (
            <MenuLink to="/onboarding/organization" icon={<IconBuilding size={18} />}>
              Join an organization
            </MenuLink>
          )}
          <button
            type="button"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
            className="flex items-center gap-3 px-5 py-4 text-left text-brand"
          >
            <IconLogOut size={18} />
            <span className="flex-1 text-sm font-bold">Log out</span>
          </button>
        </Card>
      </aside>

      <div className="rd-stagger flex min-w-0 flex-col gap-7 nav:rounded-[32px] nav:p-8 nav:glass">
        <h2 className="hidden text-3xl font-extrabold tracking-tight nav:block">Profile</h2>

        {donor && (
          <Section title="Donor status">
            <div className="grid gap-3 nav:grid-cols-3">
              <div className={cn('flex flex-col gap-2 rounded-3xl p-5', eligible ? 'bg-green-tint' : 'bg-warning-tint')}>
                <span
                  className={cn(
                    'flex size-10 items-center justify-center rounded-full text-white',
                    eligible ? 'bg-green-solid' : 'bg-warning-solid',
                  )}
                >
                  {eligible ? <IconCheck size={20} strokeWidth={3} /> : <IconClock size={20} />}
                </span>
                <span className={cn('text-[15px] font-extrabold', eligible ? 'text-green' : 'text-warning')}>
                  {eligible ? 'You can donate today' : nextDate ? `Eligible on ${formatDate(nextDate)}` : 'Not eligible yet'}
                </span>
                <span className="text-[13px] leading-snug text-soft">
                  {donor.lastDonation
                    ? `Last donation: ${lastDonation}.`
                    : "No donations logged yet. After you donate, we'll count down to your next eligible date."}
                </span>
              </div>

              <div className="flex flex-col gap-2 rounded-3xl bg-background p-5">
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-tint text-brand">
                    <IconDrop size={20} />
                  </span>
                  <Toggle checked={donor.availableToDonate} onChange={setAvailable} label="Available to donate" />
                </div>
                <span className="text-[15px] font-extrabold">Available to donate</span>
                <span className="text-[13px] leading-snug text-soft">
                  {donor.availableToDonate ? 'Visible to nearby requests.' : 'Hidden from nearby requests.'}
                </span>
              </div>

              <TelegramCard />
            </div>
            <LocationReminder />
            {availabilityError && <Note tone="warn">{availabilityError}</Note>}
          </Section>
        )}

        {/* Not only donors: requesters, staff and admins get messages on Telegram too. */}
        {!donor && <TelegramCard />}

        <Section title="Personal info">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
            <Info label="Full name" value={user.name} />
            <Info label="Contact" value={user.contact} />
            {donor && <Info label="Location" value={donor.location} />}
            {donor && (
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-soft">Blood type</dt>
                <dd className="flex items-center gap-2 text-[15px] font-bold">
                  {donor.bloodType}
                  <span className="rounded-md bg-neutral-tint px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-soft">
                    SELF-REPORTED
                  </span>
                </dd>
              </div>
            )}
          </dl>
          {donor && (
            <p className="text-[13px] text-soft">
              Your blood type gets verified the first time you donate at a blood bank.
            </p>
          )}
        </Section>

        <Section
          title="Appearance"
          hint="Dark mode is easier on the eyes at night, when many urgent alerts arrive."
        >
          <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-3">
            {THEMES.map((t) => (
              <ThemeOption
                key={t.value}
                option={t}
                selected={theme === t.value}
                onSelect={(e) => {
                  // The new theme spreads out from the middle of the card that was chosen.
                  const box = e.currentTarget.getBoundingClientRect()
                  setTheme(t.value, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
                }}
              />
            ))}
          </div>
        </Section>
      </div>
    </main>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-brand">{title}</h2>
        {hint && <p className="text-[13px] text-soft">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Stat({ value, label, small }: { value: string; label: string; small?: boolean }) {
  return (
    <div className="rounded-2xl bg-background px-1.5 py-3">
      <div className={cn('font-extrabold', small ? 'text-sm' : 'text-lg')}>{value}</div>
      <div className="mt-0.5 text-[11px] text-soft">{label}</div>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs text-soft">{label}</dt>
      <dd className="truncate text-[15px] font-bold">{value}</dd>
    </div>
  )
}

function MenuLink({
  to,
  icon,
  badge,
  children,
}: {
  to: string
  icon: ReactNode
  badge?: string
  children: ReactNode
}) {
  return (
    <Link to={to} className="flex items-center gap-3 border-b border-line px-5 py-4">
      <span className="text-soft">{icon}</span>
      <span className="flex-1 text-sm font-bold">{children}</span>
      {badge && <span className="rounded-lg bg-warning-tint px-2 py-1 text-[11px] font-bold text-warning">{badge}</span>}
      <IconChevronRight size={16} className="text-muted" />
    </Link>
  )
}

// A small preview of each look; the preview itself never changes with the current theme.
function ThemeOption({
  option,
  selected,
  onSelect,
}: {
  option: { value: ThemeChoice; label: string }
  selected: boolean
  onSelect: (e: MouseEvent<HTMLButtonElement>) => void
}) {
  const light = { page: '#fbf7f6', card: '#ffffff' }
  const dark = { page: '#232326', card: '#2d2d31' }
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'flex flex-col gap-2.5 rounded-3xl bg-background p-3 text-left transition active:scale-[0.97]',
        selected && 'ring-2 ring-brand',
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-16 overflow-hidden rounded-2xl"
        style={
          option.value === 'system'
            ? { background: `linear-gradient(105deg, ${light.page} 50%, ${dark.page} 50%)` }
            : { background: option.value === 'dark' ? dark.page : light.page }
        }
      >
        <span className="m-2.5 flex flex-1 flex-col justify-end gap-1">
          <span
            className="h-2 w-3/4 rounded-full"
            style={{ background: option.value === 'dark' ? dark.card : light.card, boxShadow: '0 1px 3px rgb(0 0 0 / 0.12)' }}
          />
          <span className="h-2 w-1/2 rounded-full bg-[#b8323f]" />
        </span>
      </span>
      <span className="flex items-center justify-between text-[13px] font-bold">
        {option.label}
        <span
          className={cn(
            'flex size-[18px] items-center justify-center rounded-full border-2',
            selected ? 'border-brand bg-brand text-white' : 'border-line',
          )}
        >
          {selected && <IconCheck size={10} strokeWidth={3.5} />}
        </span>
      </span>
    </button>
  )
}
