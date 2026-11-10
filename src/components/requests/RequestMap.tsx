import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useDonorStore } from '../../stores/donorStore'
import type { BloodRequest } from '../../types'
import { formatDistance, timeAgo } from '../../lib/format'
import { IconClose } from '../icons'
import { UrgencyBadge } from '../ui/UrgencyBadge'

// Phnom Penh, for when there is nothing to fit the map around.
const DEFAULT_CENTER: L.LatLngTuple = [11.5564, 104.9282]
const DEFAULT_ZOOM = 12
// Requests at one hospital share coordinates, so each extra pin sits this far to the side.
const SAME_PLACE_OFFSET_PX = 22

// The design's pin colors: red critical, amber urgent, grey normal.
const PIN_COLOR: Record<BloodRequest['urgency'], string> = {
  critical: 'bg-brand',
  urgent: 'bg-[#c77a12]',
  normal: 'bg-[#6b6463]',
}

function pinIcon(request: BloodRequest, offset: number, selected: boolean) {
  const size = selected ? 52 : 44
  return L.divIcon({
    className: '',
    html: `<span class="flex flex-col items-center" style="transform:translateX(${-offset}px)"><span class="flex items-center justify-center rounded-full border-[3px] border-white text-[13px] font-extrabold text-white shadow-[0_6px_14px_rgba(31,27,27,0.25)] ${PIN_COLOR[request.urgency]}" style="width:${size}px;height:${size}px">${request.bloodType}</span><span class="-mt-[3px] h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent ${selected ? 'border-t-brand' : 'border-t-white'}"></span></span>`,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 8],
  })
}

const YOU_ARE_HERE = L.divIcon({
  className: '',
  html: '<span class="block size-3.5 rounded-full border-[3px] border-white bg-[#2E6FF2] shadow-[0_0_0_5px_rgba(46,111,242,0.18)]"></span>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

// Leaflet with OpenStreetMap tiles (frontend-guide.md). Tapping a pin opens the request.
export function RequestMap({ requests }: { requests: BloodRequest[] }) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const donor = useDonorStore((s) => s.profile)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pins = useRef<L.LayerGroup | null>(null)
  const homeLat = donor?.lat
  const homeLng = donor?.lng

  useEffect(() => {
    if (!container.current) return
    const created = L.map(container.current).setView(DEFAULT_CENTER, DEFAULT_ZOOM)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created)
    pins.current = L.layerGroup().addTo(created)
    map.current = created
    // The map is hidden behind the List tab on phones, so it measures itself again when it appears.
    const observer = new ResizeObserver(() => created.invalidateSize())
    observer.observe(container.current)
    return () => {
      observer.disconnect()
      created.remove()
      map.current = null
      pins.current = null
    }
  }, [])

  useEffect(() => {
    if (!map.current || !pins.current) return
    pins.current.clearLayers()
    const placed = new Map<string, number>()
    const points: L.LatLngTuple[] = []

    for (const request of requests) {
      if (request.hospitalLat === undefined || request.hospitalLng === undefined) continue
      const point: L.LatLngTuple = [request.hospitalLat, request.hospitalLng]
      const key = point.join(',')
      const already = placed.get(key) ?? 0
      placed.set(key, already + 1)
      points.push(point)
      L.marker(point, {
        icon: pinIcon(request, already * SAME_PLACE_OFFSET_PX, request.id === selectedId),
        title: `${request.hospital}, ${request.bloodType}, ${request.urgency}`,
        alt: `${request.hospital}, ${request.bloodType}, ${request.urgency}`,
      })
        .on('click', () => setSelectedId(request.id))
        .addTo(pins.current)
    }

    if (homeLat != null && homeLng != null) {
      L.marker([homeLat, homeLng], { icon: YOU_ARE_HERE, title: 'Your saved location', alt: 'Your saved location', interactive: false }).addTo(
        pins.current,
      )
      points.push([homeLat, homeLng])
    }

    // Keep the view where the person left it while they tap between pins.
    if (selectedId) return
    if (points.length > 1) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 14 })
    else if (points.length === 1) map.current.setView(points[0], 14)
  }, [requests, homeLat, homeLng, selectedId])

  const selected = requests.find((r) => r.id === selectedId)
  const distance = selected ? formatDistance(selected.distanceKm) : null

  // `isolate` keeps Leaflet's high z-indexes under the page's header and drawer.
  return (
    <div className="relative isolate">
      <div ref={container} className="h-[340px] overflow-hidden rounded-[28px] bg-map nav:h-[calc(100dvh-260px)] nav:max-h-[720px] nav:min-h-[480px]" />
      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-[1000] flex flex-col gap-3 rounded-[26px] glass p-[18px]  nav:inset-x-auto nav:right-4 nav:bottom-4 nav:w-[340px]">
          <div className="flex items-center gap-3">
            <span className="flex size-[54px] flex-none items-center justify-center rounded-[18px] bg-brand text-[19px] font-extrabold text-white">
              {selected.bloodType}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-bold">{selected.hospital}</div>
              <div className="text-[13px] text-soft">
                {[distance ? `${distance} away` : null, `posted ${timeAgo(selected.createdAt)}`].filter(Boolean).join(' · ')}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setSelectedId(null)}
              className="flex size-8 flex-none items-center justify-center rounded-full bg-neutral-tint text-soft"
            >
              <IconClose size={14} />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold tracking-wide uppercase">
            <UrgencyBadge urgency={selected.urgency} />
            <span className="text-[13px] font-semibold tracking-normal text-soft normal-case">
              {selected.units} unit{selected.units === 1 ? '' : 's'} needed
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/requests/${selected.id}`)}
            className="h-12 rounded-full bg-brand text-[15px] font-extrabold text-white shadow-[0_10px_24px_rgb(184_50_63/0.28)]"
          >
            View request
          </button>
        </div>
      )}
    </div>
  )
}
