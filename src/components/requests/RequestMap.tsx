import { Link } from 'react-router-dom'
import type { BloodRequest } from '../../types'

// Stylized placeholder standing in for Leaflet/OSM tiles (frontend-guide.md:
// "The prototype draws a stylized SVG map... Replace with Leaflet later").
// Pin positions are fixed percentages, cycled per item — there's no real
// geocoding yet, only `distanceKm`.
const POSITIONS = [
  { top: '22%', left: '60%' },
  { top: '66%', left: '22%' },
  { top: '42%', left: '80%' },
  { top: '30%', left: '38%' },
  { top: '78%', left: '58%' },
]

const PIN_COLOR: Record<BloodRequest['urgency'], string> = {
  critical: 'bg-brand-dark',
  urgent: 'bg-brand',
  normal: 'bg-muted',
}

export function RequestMap({ requests }: { requests: BloodRequest[] }) {
  return (
    <div className="relative h-[340px] overflow-hidden nav:h-[calc(100dvh-200px)] nav:max-h-[720px] nav:min-h-[480px] rounded-2xl border border-line bg-[#EFEAE4]">
      <div className="absolute top-[38%] right-0 left-0 h-0.5 bg-[#DFD5CC]" />
      <div className="absolute top-[72%] right-0 left-0 h-0.5 bg-[#DFD5CC]" />
      <div className="absolute top-0 bottom-0 left-[28%] w-0.5 bg-[#DFD5CC]" />
      <div className="absolute top-0 bottom-0 left-[66%] w-0.5 bg-[#DFD5CC]" />

      {/* "You are here" marker */}
      <span
        className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#2E6FF2] shadow-[0_0_0_5px_rgba(46,111,242,0.18)]"
        style={{ top: '55%', left: '46%' }}
      />

      {requests.map((r, i) => {
        const pos = POSITIONS[i % POSITIONS.length]
        return (
          <Link
            key={r.id}
            to={`/requests/${r.id}`}
            aria-label={`${r.hospital}, ${r.bloodType}, ${r.urgency}`}
            className={`absolute flex size-[34px] -translate-x-1/2 -translate-y-full items-center justify-center rounded-[50%_50%_50%_0] shadow-md ${PIN_COLOR[r.urgency]}`}
            style={{ top: pos.top, left: pos.left, transform: 'translate(-50%,-100%) rotate(-45deg)' }}
          >
            <span className="rotate-45 font-display text-[11px] font-bold text-white">{r.bloodType}</span>
          </Link>
        )
      })}
    </div>
  )
}
