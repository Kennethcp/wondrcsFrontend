// Caller location: the `caller_location` event of the call socket, and the area name behind a coordinate.

export type CallLocation = {
  latitude: number
  longitude: number
  /** Radius in metres, or null when the device did not report it. */
  accuracy: number | null
  sharedAt: number
}

const within = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit

/** Reads a `caller_location` payload; null when it holds no usable coordinate. */
export function toCallLocation(payload: unknown): CallLocation | null {
  const { latitude, longitude, accuracy, sharedAt } = (payload ?? {}) as Record<string, unknown>
  if (!within(latitude, 90) || !within(longitude, 180)) return null
  const at = typeof sharedAt === 'string' ? Date.parse(sharedAt) : Number.NaN
  return {
    latitude,
    longitude,
    accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null,
    sharedAt: Number.isNaN(at) ? Date.now() : at,
  }
}

type Address = Partial<Record<string, string>>

/** Kelurahan, kecamatan, kota/kabupaten, provinsi. OpenStreetMap names these levels differently per region. */
export function areaName(address: Address): string | null {
  const village = address.village ?? address.suburb
  const district = address.municipality ?? address.city_district ?? address.district ?? (address.village && address.suburb) ?? address.town
  const city = address.city ?? address.county ?? address.region
  const province = address['ISO3166-2-lvl4'] === 'ID-JK' ? 'DKI Jakarta' : address.state
  return [...new Set([village, district, city, province].filter(Boolean))].join(', ') || null
}

const areas = new Map<string, string | null>()

/** Three decimals (about 110 m) are enough for a kelurahan and keep the exact position out of the request. */
export const areaKey = ({ latitude, longitude }: Pick<CallLocation, 'latitude' | 'longitude'>) =>
  `${latitude.toFixed(3)},${longitude.toFixed(3)}`

/** Looks the area up at OpenStreetMap Nominatim. Null when the point has no named area (e.g. at sea). */
export async function findArea(location: Pick<CallLocation, 'latitude' | 'longitude'>, signal?: AbortSignal): Promise<string | null> {
  const key = areaKey(location)
  const known = areas.get(key)
  if (known !== undefined) return known
  const [lat, lon] = key.split(',')
  const query = new URLSearchParams({ format: 'jsonv2', lat, lon, zoom: '14', 'accept-language': 'id' })
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, { signal })
  if (!response.ok) throw new Error(`Reverse geocoding failed: ${response.status}`)
  const { address } = (await response.json()) as { address?: Address }
  const area = address ? areaName(address) : null
  areas.set(key, area)
  return area
}
