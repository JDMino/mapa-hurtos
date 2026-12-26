export type LngLat = {
  lng: number
  lat: number
}

export type BBox = {
  minLng: number
  minLat: number
  maxLng: number
  maxLat: number
}

// Centro de Gran Resistencia y geocerca final (docs/02 §8, validada en F4.2).
// Cubre los distritos municipales de Resistencia, Barranqueras, Fontana y Puerto Vilelas
// con ~0,6 km de margen, sin incluir Puerto Tirol ni Corrientes Capital.
export const GRAN_RESISTENCIA_CENTER: LngLat = {
  lng: -58.9775,
  lat: -27.4615,
}

export const GRAN_RESISTENCIA_BBOX: BBox = {
  minLng: -59.08,
  minLat: -27.545,
  maxLng: -58.875,
  maxLat: -27.378,
}

export const SNAP_GRID_DEGREES = 0.0005

export function snapCoord(value: number, grid = SNAP_GRID_DEGREES): number {
  const snapped = Math.round(value / grid) * grid
  // Avoid floating point artifacts like -58.98349999999999
  return Number(snapped.toFixed(6))
}

export function snapPoint(point: LngLat, grid = SNAP_GRID_DEGREES): LngLat {
  return {
    lng: snapCoord(point.lng, grid),
    lat: snapCoord(point.lat, grid),
  }
}

export function isWithinBBox(point: LngLat, bbox: BBox = GRAN_RESISTENCIA_BBOX): boolean {
  return (
    point.lng >= bbox.minLng &&
    point.lng <= bbox.maxLng &&
    point.lat >= bbox.minLat &&
    point.lat <= bbox.maxLat
  )
}

export function isWithinGeofence(point: LngLat): boolean {
  return isWithinBBox(point, GRAN_RESISTENCIA_BBOX)
}
