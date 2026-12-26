import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { toReportsGeoJson } from '../reports/reportsGeoJson.ts'
import type { PublicReport } from '../reports/reportsApi.ts'
import {
  getHeatmapPaint,
  REPORTS_HEATMAP_LAYER_ID,
  REPORTS_SOURCE_ID,
} from './heatmapLayer.ts'

export function ensureReportsHeatLayer(map: MapLibreMap, reports: PublicReport[]): void {
  const data = toReportsGeoJson(reports)
  const existing = map.getSource(REPORTS_SOURCE_ID) as GeoJSONSource | undefined

  if (existing) {
    existing.setData(data)
    return
  }

  map.addSource(REPORTS_SOURCE_ID, {
    type: 'geojson',
    data,
  })

  map.addLayer({
    id: REPORTS_HEATMAP_LAYER_ID,
    type: 'heatmap',
    source: REPORTS_SOURCE_ID,
    maxzoom: 17,
    paint: getHeatmapPaint(),
  })
}
