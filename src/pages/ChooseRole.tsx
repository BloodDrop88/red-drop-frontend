import { Link, useNavigate } from 'react-router-dom'
import { IconBuilding, IconChevronLeft, IconChevronRight, IconDrop } from '../components/icons'
import { StepProgress } from '../components/ui/StepProgress'

const ROLES = [
  {
    to: '/onboarding/donor',
    title: 'I want to donate and request for blood',
    subtitle: 'Get matched to urgent requests near you',
    icon: IconDrop,
    iconClass: 'bg-brand-tint text-brand',
  },
  {
    to: '/onboarding/organization',
    title: 'I represent a hospital or blood bank',
    subtitle: 'Post verified requests and manage donors',
    icon: IconBuilding,
    iconClass: 'bg-neutral-tint text-ink',
  },
]

export default function ChooseRole() {
  const navigate = useNavigate()

  return (
    <main className="mx-auto flex w-full max-w-[480px] sm:max-w-[600px] flex-1 flex-col gap-6 px-5 pt-7 pb-10">
      <button
        type="button"
        aria-label="Back"
        onClick={() => navigate(-1)}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
      >
        <IconChevronLeft size={20} />
      </button>

      <StepProgress step={2} label="Role" />

      <div>
        <h1 className="font-display text-2xl font-semibold">How will you use Red Drop?</h1>
        <p className="mt-1.5 text-sm text-soft">You can add the other role later from your profile.</p>
      </div>

      <div className="flex flex-col gap-3">
        {ROLES.map(({ to, title, subtitle, icon: Icon, iconClass }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center gap-3.5 rounded-[18px] border-[1.5px] border-line bg-surface p-[18px]"
          >
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}>
              <Icon size={24} />
            </span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{title}</span>
              <span className="mt-[3px] block text-xs text-soft">{subtitle}</span>
            </span>
            <IconChevronRight size={18} className="shrink-0 text-muted" />
          </Link>
        ))}
      </div>
    </main>
  )
}