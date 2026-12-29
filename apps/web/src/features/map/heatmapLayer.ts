import type { ExpressionSpecification, HeatmapLayerSpecification } from 'maplibre-gl'

export const REPORTS_SOURCE_ID = 'reports'
export const REPORTS_HEATMAP_LAYER_ID = 'reports-heat'

// El peso de public_reports va de 0.1 a 1.25; cubrimos todo el rango para que
// cada confirmación adicional siga aumentando el peso del heatmap (docs/01 §"Votos").
const HEATMAP_WEIGHT: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['coalesce', ['get', 'weight'], 0.5],
  0,
  0,
  1.25,
  1.25,
]

// Rampa azul -> cian -> amarillo -> naranja (no solo rojo), con alpha bajo al inicio
// para que zonas con pocos reportes no "griten" y la lectura sea gradual.
const HEATMAP_COLOR: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['heatmap-density'],
  0,
  'rgba(37, 99, 235, 0)',
  0.2,
  'rgba(37, 99, 235, 0.35)',
  0.4,
  'rgba(14, 165, 233, 0.55)',
  0.6,
  'rgba(250, 204, 21, 0.72)',
  0.8,
  'rgba(249, 115, 22, 0.85)',
  1,
  'rgba(220, 38, 38, 0.92)',
]

const HEATMAP_INTENSITY: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  10,
  0.7,
  13,
  1.2,
  16,
  1.8,
]

const HEATMAP_RADIUS: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  10,
  14,
  13,
  24,
  16,
  38,
]

const HEATMAP_OPACITY: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  10,
  0.85,
  15,
  0.7,
  17,
  0.25,
]

export function getHeatmapPaint(): HeatmapLayerSpecification['paint'] {
  return {
    'heatmap-weight': HEATMAP_WEIGHT,
    'heatmap-intensity': HEATMAP_INTENSITY,
    'heatmap-color': HEATMAP_COLOR,
    'heatmap-radius': HEATMAP_RADIUS,
    'heatmap-opacity': HEATMAP_OPACITY,
  }
}
