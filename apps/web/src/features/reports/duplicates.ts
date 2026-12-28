import type { LngLat } from '@mapa/shared'
import type { PublicReport } from './reportsApi.ts'

export const DUPLICATE_RADIUS_METERS = 100

const EARTH_RADIUS_METERS = 6_371_000

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Distancia aproximada en metros entre dos coordenadas WGS84. */
export function distanceMeters(a: LngLat, b: LngLat): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const lat1 = toRadians(a.lat)
  const lat2 = toRadians(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function todayAr(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

function minusDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

export type NearDuplicate = {
  report: PublicReport
  distanceMeters: number
}

/** Reportes visibles del mismo tipo, a <= 100 m y de hoy o ayer (24 h). */
export function findNearDuplicates(
  reports: readonly PublicReport[],
  point: LngLat,
  crimeType: string,
  today = todayAr(),
): NearDuplicate[] {
  if (!crimeType) return []
  const since = minusDays(today, 1)

  return reports
    .filter(
      (report) =>
        report.crime_type === crimeType &&
        report.occurred_on >= since &&
        report.occurred_on <= today,
    )
    .map((report) => ({
      report,
      distanceMeters: distanceMeters(point, { lat: report.lat, lng: report.lng }),
    }))
    .filter((entry) => entry.distanceMeters <= DUPLICATE_RADIUS_METERS)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
}
