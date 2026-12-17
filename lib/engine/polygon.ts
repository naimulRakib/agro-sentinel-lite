/** Plot boundaries. Flat-earth arithmetic is accurate to well under 1% for a field-sized shape. */
export type Point = [lat: number, lng: number]

const M_PER_DEG = 111_320
/** One decimal (শতাংশ) is 1/100 acre. */
export const M2_PER_DECIMAL = 40.4686

export function areaM2(points: Point[]): number {
  if (points.length < 3) return 0
  const lat0 = points.reduce((s, p) => s + p[0], 0) / points.length
  const kx = M_PER_DEG * Math.cos((lat0 * Math.PI) / 180)
  const xy = points.map(([lat, lng]) => [(lng - points[0][1]) * kx, (lat - points[0][0]) * M_PER_DEG])
  let twice = 0
  for (let i = 0; i < xy.length; i++) {
    const [x1, y1] = xy[i]
    const [x2, y2] = xy[(i + 1) % xy.length]
    twice += x1 * y2 - x2 * y1
  }
  return Math.abs(twice) / 2
}

export const areaDecimals = (points: Point[]) => areaM2(points) / M2_PER_DECIMAL

/** The standard bigha used in Bangladesh, 1338 m² (about 33 decimals). Local bighas differ, so it is shown as "about". */
export const M2_PER_BIGHA = 1338
export const decimalsToBigha = (decimals: number) => (decimals * M2_PER_DECIMAL) / M2_PER_BIGHA

export const centre = (points: Point[]): Point => [
  points.reduce((s, p) => s + p[0], 0) / points.length,
  points.reduce((s, p) => s + p[1], 0) / points.length,
]
