import { IconPin } from '../icons'
import { Link } from '../../lib/links'
import { useDonorStore } from '../../stores/donorStore'

// Shown to a donor whose shared location is missing: without it they are never alerted (domain-rules.md, Donor
// eligibility and matching). Most donors without one had typed an area name and thought that was enough.
export function LocationReminder() {
  const donor = useDonorStore((s) => s.profile)
  if (!donor || donor.lat != null) return null

  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl bg-warning-tint px-5 py-4 text-warning">
      <div className="flex items-start gap-2.5">
        <IconPin size={18} className="mt-0.5 shrink-0" />
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-bold">You won't get any alerts yet</span>
          <span className="text-[13px] leading-snug">
            Red Drop alerts donors within 10 km of a hospital, so it needs to know where you are. An area name is not
            enough.
          </span>
        </div>
      </div>
      <Link
        to="/profile/edit"
        className="flex h-10 items-center justify-center rounded-full bg-warning-solid px-4 text-[13px] font-bold text-white"
      >
        Share my location
      </Link>
    </div>
  )
}
