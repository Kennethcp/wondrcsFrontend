import { useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import type { CallLocation } from '../../utilities/location'

const ZOOM = 16
const POINT = { radius: 8, weight: 3, color: '#ffffff', fillColor: '#ff6a13', fillOpacity: 1 }
const ACCURACY = { weight: 1, color: '#ff6a13', fillColor: '#ff6a13', fillOpacity: 0.12, interactive: false }

/** OpenStreetMap map with a point on the location and a circle for its accuracy. */
export function LocationMap({ location: { latitude, longitude, accuracy } }: { location: CallLocation }) {
  const container = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let disposed = false
    let map: LeafletMap | undefined
    let observer: ResizeObserver | undefined

    async function draw() {
      // Loaded on first use (its own chunk): most pages never show a map.
      const [{ default: L }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      if (disposed || !container.current) return
      const point = L.latLng(latitude, longitude)
      // No wheel zoom: scrolling the page over the map must keep scrolling the page.
      map = L.map(container.current, { scrollWheelZoom: false }).setView(point, ZOOM)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(map)
      if (accuracy) {
        L.circle(point, { ...ACCURACY, radius: accuracy }).addTo(map)
        map.fitBounds(point.toBounds(accuracy * 2), { maxZoom: ZOOM, animate: false })
      }
      L.circleMarker(point, POINT).addTo(map)
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => map?.invalidateSize())
        observer.observe(container.current)
      }
    }

    draw().then(
      () => { if (!disposed) setFailed(false) },
      () => { if (!disposed) setFailed(true) },
    )
    return () => {
      disposed = true
      observer?.disconnect()
      map?.remove()
    }
  }, [latitude, longitude, accuracy])

  return (
    <div className="relative">
      {/* isolate: keeps Leaflet's z-indexes below modals and toasts. */}
      <div ref={container} role="region" aria-label="Peta lokasi nasabah" className="isolate h-56 overflow-hidden rounded-2xl bg-surface" />
      {failed && <p role="alert" className="absolute inset-0 grid place-items-center px-4 text-center text-xs text-ink-soft">Peta belum bisa dimuat. Koordinat tetap tersedia di bawah.</p>}
    </div>
  )
}
