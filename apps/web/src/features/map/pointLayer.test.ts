import { describe, expect, it } from 'vitest'
import {
  CRIME_TYPE_COLORS,
  getCrimeTypeLabel,
  getPointColorExpression,
  getPointPaint,
  REPORTS_POINTS_LAYER_ID,
} from './pointLayer.ts'

describe('pointLayer', () => {
  it('usa un id estable para la capa de puntos', () => {
    expect(REPORTS_POINTS_LAYER_ID).toBe('reports-points')
  })

  it('mapea cada tipo de delito a un color distinto (no solo rojo)', () => {
    const expr = getPointColorExpression() as unknown[]
    expect(expr[0]).toBe('match')
    expect(expr).toContain('robo_persona')
    expect(expr).toContain(CRIME_TYPE_COLORS.robo_persona)
    expect(expr).toContain('comercio')
    expect(expr).toContain(CRIME_TYPE_COLORS.comercio)
    expect(new Set(Object.values(CRIME_TYPE_COLORS)).size).toBe(6)
  })

  it('define paint con opacidad por zoom (visible a zoom alto)', () => {
    const paint = getPointPaint() as Record<string, unknown>
    expect(paint['circle-opacity']).toEqual(['interpolate', ['linear'], ['zoom'], 13, 0, 14, 0.9])
    // Borde distingue prensa (oscuro) de ciudadano (blanco).
    expect(paint['circle-stroke-color']).toEqual([
      'match',
      ['get', 'source'],
      'press',
      '#111827',
      '#ffffff',
    ])
  })

  it('resuelve labels de tipo con fallback seguro', () => {
    expect(getCrimeTypeLabel('robo_persona')).toBe('Robo a persona')
    expect(getCrimeTypeLabel('desconocido')).toBe('desconocido')
  })
})
