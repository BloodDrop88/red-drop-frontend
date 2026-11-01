import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useDonorStore } from '../../stores/donorStore'
import type { BloodRequest } from '../../types'

// Phnom Penh, for when there is nothing to fit the map around.
const DEFAULT_CENTER: L.LatLngTuple = [11.5564, 104.9282]
const DEFAULT_ZOOM = 12
// Requests at one hospital share coordinates, so each extra pin sits this far to the side.
const SAME_PLACE_OFFSET_PX = 22

const PIN_COLOR: Record<BloodRequest['urgency'], string> = {
  critical: 'bg-brand-dark',
  urgent: 'bg-brand',
  normal: 'bg-muted',
}

function pinIcon(request: BloodRequest, offset: number) {
  return L.divIcon({
    className: '',
    html: `<span class="flex size-[34px] items-center justify-center rounded-[50%_50%_50%_0] shadow-md ${PIN_COLOR[request.urgency]}" style="transform:rotate(-45deg)"><span class="font-display text-[11px] font-bold text-white" style="transform:rotate(45deg)">${request.bloodType}</span></span>`,
    iconSize: [34, 34],
    iconAnchor: [17 - offset, 40],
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
        icon: pinIcon(request, already * SAME_PLACE_OFFSET_PX),
        title: `${request.hospital}, ${request.bloodType}, ${request.urgency}`,
        alt: `${request.hospital}, ${request.bloodType}, ${request.urgency}`,
      })
        .on('click', () => navigate(`/requests/${request.id}`))
        .addTo(pins.current)
    }

    if (homeLat != null && homeLng != null) {
      L.marker([homeLat, homeLng], { icon: YOU_ARE_HERE, title: 'Your saved location', alt: 'Your saved location', interactive: false }).addTo(
        pins.current,
      )
      points.push([homeLat, homeLng])
    }

    if (points.length > 1) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 14 })
    else if (points.length === 1) map.current.setView(points[0], 14)
  }, [requests, homeLat, homeLng, navigate])

  // `isolate` keeps Leaflet's high z-indexes under the page's header and drawer.
  return <div ref={container} className="isolate h-[340px] overflow-hidden rounded-2xl border border-line bg-[#EFEAE4] nav:h-[calc(100dvh-200px)] nav:max-h-[720px] nav:min-h-[480px]" />
}
