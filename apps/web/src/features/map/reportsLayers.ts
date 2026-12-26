import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { toReportsGeoJson } from '../reports/reportsGeoJson.ts'
import type { PublicReport } from '../reports/reportsApi.ts'
import {
  getHeatmapPaint,
  REPORTS_HEATMAP_LAYER_ID,
  REPORTS_SOURCE_ID,
} from './heatmapLayer.ts'
import { getPointPaint, REPORTS_POINTS_LAYER_ID } from './pointLayer.ts'
import { getLayerVisibility } from './layerVisibility.ts'
import type { MapViewMode } from './mapViewMode.ts'

export function ensureReportsLayers(map: MapLibreMap, reports: PublicReport[]): void {
  const data = toReportsGeoJson(reports)
  const existing = map.getSource(REPORTS_SOURCE_ID) as GeoJSONSource | undefined

  if (existing) {
    existing.setData(data)
  } else {
    map.addSource(REPORTS_SOURCE_ID, {
      type: 'geojson',
      data,
    })
  }

  if (!map.getLayer(REPORTS_HEATMAP_LAYER_ID)) {
    map.addLayer({
      id: REPORTS_HEATMAP_LAYER_ID,
      type: 'heatmap',
      source: REPORTS_SOURCE_ID,
      maxzoom: 17,
      paint: getHeatmapPaint(),
    })
  }

  if (!map.getLayer(REPORTS_POINTS_LAYER_ID)) {
    map.addLayer({
      id: REPORTS_POINTS_LAYER_ID,
      type: 'circle',
      source: REPORTS_SOURCE_ID,
      minzoom: 13,
      paint: getPointPaint(),
    })
  }
}

export function applyReportsLayerVisibility(map: MapLibreMap, mode: MapViewMode): void {
  const visibility = getLayerVisibility(mode)

  if (map.getLayer(REPORTS_HEATMAP_LAYER_ID)) {
    map.setLayoutProperty(REPORTS_HEATMAP_LAYER_ID, 'visibility', visibility.heat)
  }
  if (map.getLayer(REPORTS_POINTS_LAYER_ID)) {
    map.setLayoutProperty(REPORTS_POINTS_LAYER_ID, 'visibility', visibility.points)
  }
}
