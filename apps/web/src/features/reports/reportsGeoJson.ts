import type { FeatureCollection, Point } from 'geojson'
import type { PublicReport } from './reportsApi.ts'

export type ReportFeatureProperties = Pick<
  PublicReport,
  | 'id'
  | 'crime_type'
  | 'stolen_item'
  | 'modus'
  | 'place_type'
  | 'offenders'
  | 'violence'
  | 'occurred_on'
  | 'time_band'
  | 'denounced'
  | 'source'
  | 'source_url'
  | 'confirmations'
  | 'weight'
>

export type ReportsGeoJson = FeatureCollection<Point, ReportFeatureProperties>

export function toReportsGeoJson(reports: PublicReport[]): ReportsGeoJson {
  return {
    type: 'FeatureCollection',
    features: reports.map((report) => ({
      type: 'Feature',
      properties: {
        id: report.id,
        crime_type: report.crime_type,
        stolen_item: report.stolen_item,
        modus: report.modus,
        place_type: report.place_type,
        offenders: report.offenders,
        violence: report.violence,
        occurred_on: report.occurred_on,
        time_band: report.time_band,
        denounced: report.denounced,
        source: report.source,
        source_url: report.source_url,
        confirmations: report.confirmations,
        weight: report.weight,
      },
      geometry: {
        type: 'Point',
        coordinates: [report.lng, report.lat],
      },
    })),
  }
}
