import { distanceKm } from '../engine/geo'

export interface OsmElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export type SiteType = 'brick_kiln' | 'dyeing' | 'tannery' | 'textile' | 'other'

export interface Site {
  osmId: string
  name: string
  type: SiteType
  lat: number
  lng: number
  baseLoad: number
}

/** Features closer than this are treated as one site (a kiln is often a yard plus a chimney). */
const SAME_SITE_KM = 0.3

/** Our own heuristic weights, not measurements. An unidentified site counts for much less than a kiln. */
const LOAD: Record<SiteType, number> = { brick_kiln: 1.2, tannery: 1.0, dyeing: 0.9, textile: 0.6, other: 0.3 }

export function siteType(tags: Record<string, string>): SiteType {
  const text = [tags.industrial, tags.product, tags.name, tags['name:en']].join(' ').toLowerCase()
  if (tags.man_made === 'kiln' || tags.landuse === 'brickyard' || tags.craft === 'brickmaker' || /brick/.test(text)) return 'brick_kiln'
  if (/tanner|leather/.test(text)) return 'tannery'
  if (/dye/.test(text)) return 'dyeing'
  if (/textile|garment|spinning|apparel/.test(text)) return 'textile'
  return 'other'
}

export function mergeSites(elements: OsmElement[]): Site[] {
  const features = elements.flatMap((e) => {
    const lat = e.lat ?? e.center?.lat
    const lng = e.lon ?? e.center?.lon
    if (lat === undefined || lng === undefined) return []
    return [{ osmId: `${e.type}/${e.id}`, name: e.tags?.['name:en'] ?? e.tags?.name, type: siteType(e.tags ?? {}), lat, lng }]
  })
  // Identified features first, so an anonymous chimney joins the kiln beside it rather than the reverse.
  features.sort((a, b) => Number(a.type === 'other') - Number(b.type === 'other') || a.osmId.localeCompare(b.osmId))

  const sites: Site[] = []
  for (const f of features) {
    const near = sites.find((s) => (s.type === f.type || f.type === 'other') && distanceKm(s, f) <= SAME_SITE_KM)
    if (near) continue
    const label = f.type === 'brick_kiln' ? 'Brick kiln' : f.type === 'other' ? 'Industrial site' : `${f.type[0].toUpperCase()}${f.type.slice(1)} works`
    sites.push({ ...f, name: f.name ?? `${label} (${f.osmId})`, lat: +f.lat.toFixed(5), lng: +f.lng.toFixed(5), baseLoad: LOAD[f.type] })
  }
  return sites
}
