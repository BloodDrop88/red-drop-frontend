import { useEffect, useRef, type ReactNode } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useDonorStore } from '../../stores/donorStore'
import type { ApiBloodBank } from '../../api/bloodBanks'

// Phnom Penh, for when there is nothing to fit the map around.
const DEFAULT_CENTER: L.LatLngTuple = [11.5564, 104.9282]
const DEFAULT_ZOOM = 12

const dropPath = 'M12 2.5c3.5 4.2 6.5 7.8 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.7 3-7.3 6.5-11.5z'

// Green when open, grey when closed or unknown; the chosen bank is larger with a red tip.
function pinIcon(bank: ApiBloodBank, selected: boolean) {
  const size = selected ? 50 : 42
  const color = bank.openNow ? 'bg-green-solid' : 'bg-[#6b6463]'
  return L.divIcon({
    className: '',
    html: `<span class="flex flex-col items-center"><span class="flex items-center justify-center rounded-full border-[3px] border-white text-white shadow-[0_6px_14px_rgba(31,27,27,0.25)] ${color}" style="width:${size}px;height:${size}px"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="${dropPath}"/></svg></span><span class="-mt-[3px] h-0 w-0 border-x-[7px] border-t-[10px] border-x-transparent ${selected ? 'border-t-brand' : 'border-t-white'}"></span></span>`,
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 8],
  })
}

const YOU_ARE_HERE = L.divIcon({
  className: '',
  html: '<span class="block size-4 rounded-full border-[3px] border-white bg-[#1f6fb5] shadow-[0_0_0_8px_rgba(31,111,181,0.18)]"></span>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

interface Props {
  banks: ApiBloodBank[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  // Shown over the map, for the chosen bank's card.
  overlay?: ReactNode
}

// Leaflet with OpenStreetMap tiles. Tapping a pin chooses that bank.
export function BankMap({ banks, selectedId, onSelect, overlay }: Props) {
  const donor = useDonorStore((s) => s.profile)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pins = useRef<L.LayerGroup | null>(null)
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  })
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
    const points: L.LatLngTuple[] = []

    for (const bank of banks) {
      const point: L.LatLngTuple = [bank.lat, bank.lng]
      points.push(point)
      L.marker(point, {
        icon: pinIcon(bank, bank.id === selectedId),
        title: bank.name,
        alt: bank.name,
        zIndexOffset: bank.id === selectedId ? 1000 : 0,
      })
        .on('click', () => onSelectRef.current(bank.id))
        .addTo(pins.current)
    }

    if (homeLat != null && homeLng != null) {
      L.marker([homeLat, homeLng], { icon: YOU_ARE_HERE, title: 'Your saved location', alt: 'Your saved location', interactive: false }).addTo(
        pins.current,
      )
      points.push([homeLat, homeLng])
    }

    // Keep the view where the person left it while they tap between banks.
    if (selectedId) return
    if (points.length > 1) map.current.fitBounds(points, { padding: [40, 40], maxZoom: 14 })
    else if (points.length === 1) map.current.setView(points[0], 14)
  }, [banks, selectedId, homeLat, homeLng])

  // Moving the map to the chosen bank, e.g. when it was picked from the list.
  useEffect(() => {
    const bank = banks.find((b) => b.id === selectedId)
    if (bank && map.current) map.current.panTo([bank.lat, bank.lng])
  }, [banks, selectedId])

  return (
    <div className="relative isolate">
      <div ref={container} className="h-[340px] overflow-hidden rounded-[28px] bg-map nav:h-[calc(100dvh-280px)] nav:max-h-[720px] nav:min-h-[480px]" />
      <div className="pointer-events-none absolute top-3 left-3 z-[1000] flex gap-3.5 rounded-2xl glass px-3.5 py-2.5 text-xs font-semibold text-label ">
        <Legend color="bg-green-solid" label="Open" />
        <Legend color="bg-[#6b6463]" label="Closed" />
        <Legend color="bg-[#1f6fb5]" label="You" />
      </div>
      {overlay}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-2.5 rounded-full ${color}`} />
      {label}
    </span>
  )
}
