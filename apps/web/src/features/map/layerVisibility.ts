import { getHeatmapPaint, REPORTS_HEATMAP_LAYER_ID, REPORTS_SOURCE_ID } from './heatmapLayer.ts'
import { getPointPaint, REPORTS_POINTS_LAYER_ID } from './pointLayer.ts'
import type { MapViewMode } from './mapViewMode.ts'

export function getLayerVisibility(mode: MapViewMode) {
  return {
    heat: mode === 'calor' || mode === 'ambos' ? 'visible' : 'none',
    points: mode === 'puntos' || mode === 'ambos' ? 'visible' : 'none',
  } as const
}

export { getHeatmapPaint, getPointPaint, REPORTS_HEATMAP_LAYER_ID, REPORTS_POINTS_LAYER_ID, REPORTS_SOURCE_ID }
