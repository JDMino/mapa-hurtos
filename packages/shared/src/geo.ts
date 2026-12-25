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

// Centro aproximado de Gran Resistencia y geocerca inicial (docs/02 §8, F4.2 la valida).
export const GRAN_RESISTENCIA_CENTER: LngLat = {
  lng: -58.9839,
  lat: -27.4606,
}

export const GRAN_RESISTENCIA_BBOX: BBox = {
  minLng: -59.12,
  minLat: -27.56,
  maxLng: -58.85,
  maxLat: -27.36,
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
