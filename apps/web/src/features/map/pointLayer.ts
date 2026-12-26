import type {
  CircleLayerSpecification,
  ExpressionSpecification,
} from 'maplibre-gl'
import { CRIME_TYPE_LABELS, CRIME_TYPES, type CrimeType } from '@mapa/shared'

export const REPORTS_POINTS_LAYER_ID = 'reports-points'

export const CRIME_TYPE_COLORS: Record<CrimeType, string> = {
  robo_persona: '#2563eb',
  arrebato_motochorro: '#dc2626',
  vehiculo: '#7c3aed',
  domicilio: '#ea580c',
  comercio: '#0f766e',
  otro: '#4b5563',
}

export const CRIME_TYPE_RADIUS: Record<CrimeType, number> = {
  robo_persona: 5,
  arrebato_motochorro: 6,
  vehiculo: 5.5,
  domicilio: 5,
  comercio: 5.5,
  otro: 4.5,
}

export const CRIME_TYPE_STROKE_WIDTH: Record<CrimeType, number> = {
  robo_persona: 1.5,
  arrebato_motochorro: 2.8,
  vehiculo: 1.5,
  domicilio: 2.8,
  comercio: 2,
  otro: 1.5,
}

function matchByCrimeType<T>(
  values: Record<CrimeType, T>,
  fallback: T,
): ExpressionSpecification {
  const expression: unknown[] = ['match', ['get', 'crime_type']]
  for (const type of CRIME_TYPES) {
    expression.push(type, values[type])
  }
  expression.push(fallback)
  return expression as ExpressionSpecification
}

export function getPointColorExpression(): ExpressionSpecification {
  return matchByCrimeType(CRIME_TYPE_COLORS, '#4b5563')
}

export function getPointRadiusExpression(): ExpressionSpecification {
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    13,
    ['*', matchByCrimeType(CRIME_TYPE_RADIUS, 4.5), 0.7],
    15,
    matchByCrimeType(CRIME_TYPE_RADIUS, 4.5),
    18,
    ['*', matchByCrimeType(CRIME_TYPE_RADIUS, 4.5), 1.3],
  ] as unknown as ExpressionSpecification
}

export function getPointStrokeWidthExpression(): ExpressionSpecification {
  return matchByCrimeType(CRIME_TYPE_STROKE_WIDTH, 1.5)
}

export function getPointPaint(): CircleLayerSpecification['paint'] {
  return {
    'circle-color': getPointColorExpression(),
    'circle-radius': getPointRadiusExpression(),
    // Prensa se distingue con borde oscuro; ciudadano con borde blanco.
    'circle-stroke-color': [
      'match',
      ['get', 'source'],
      'press',
      '#111827',
      '#ffffff',
    ],
    'circle-stroke-width': getPointStrokeWidthExpression(),
    'circle-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 0.9],
    'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1],
  }
}

export function getCrimeTypeLabel(type: string): string {
  if (type in CRIME_TYPE_LABELS) {
    return CRIME_TYPE_LABELS[type as CrimeType]
  }
  return type
}
