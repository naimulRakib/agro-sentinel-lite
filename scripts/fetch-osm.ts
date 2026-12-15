/**
 * Refresh data/osm-sources.json from OpenStreetMap (Overpass API).
 *
 *   npx tsx scripts/fetch-osm.ts [saved-overpass-response.json]
 *
 * © OpenStreetMap contributors, ODbL 1.0. A mapped site says that something is there,
 * not what it emits or whether it is running: the weights below are our own heuristics.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { mergeSites, type OsmElement } from '../lib/sources/osm'

const BOX = '23.55,90.15,24.10,90.65' // Savar, Gazipur, Dhaka, Narayanganj
const FILTERS = ['"man_made"="kiln"', '"man_made"="chimney"', '"landuse"="brickyard"', '"craft"="brickmaker"', '"industrial"', '"landuse"="industrial"']

async function download(): Promise<{ elements: OsmElement[] }> {
  const query = `[out:json][timeout:90];(${FILTERS.map((f) => `nwr[${f}](${BOX});`).join('')});out center tags;`
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST', headers: { 'User-Agent': 'agrosentinel-hackathon' }, body: new URLSearchParams({ data: query }),
  })
  if (!res.ok) throw new Error(`Overpass answered ${res.status}`)
  return res.json()
}

async function main() {
  const file = process.argv[2]
  const raw = file ? JSON.parse(readFileSync(file, 'utf8')) : await download()
  const sources = mergeSites(raw.elements)
  writeFileSync('data/osm-sources.json', JSON.stringify({
    attribution: '© OpenStreetMap contributors (ODbL 1.0)', fetched: new Date().toISOString().slice(0, 10), box: BOX, sources,
  }) + '\n')
  console.log(`${raw.elements.length} OSM features -> ${sources.length} sites`)
}

main()
