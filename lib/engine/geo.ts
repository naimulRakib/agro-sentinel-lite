export interface LatLng {
  lat: number
  lng: number
}

const EARTH_RADIUS_KM = 6371
const rad = (deg: number) => (deg * Math.PI) / 180

/** Wraps any angle into [0, 360). */
export const normaliseDeg = (deg: number) => ((deg % 360) + 360) % 360

/** Great-circle distance (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Initial compass bearing from `from` towards `to`: 0 = north, 90 = east. */
export function bearingDeg(from: LatLng, to: LatLng): number {
  const dLng = rad(to.lng - from.lng)
  const y = Math.sin(dLng) * Math.cos(rad(to.lat))
  const x =
    Math.cos(rad(from.lat)) * Math.sin(rad(to.lat)) -
    Math.sin(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.cos(dLng)
  return normaliseDeg((Math.atan2(y, x) * 180) / Math.PI)
}

/** Smallest difference between two compass directions, in [0, 180]. */
export function angleBetweenDeg(a: number, b: number): number {
  const d = Math.abs(normaliseDeg(a) - normaliseDeg(b))
  return d > 180 ? 360 - d : d
}
