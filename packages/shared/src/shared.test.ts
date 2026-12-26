import { describe, expect, it } from 'vitest'
import {
  CRIME_TYPES,
  createReportSchema,
  isWithinGeofence,
  reportFiltersSchema,
  snapPoint,
} from './index.ts'

describe('shared geo', () => {
  it('snapPoint ajusta a grilla de 0.0005', () => {
    expect(snapPoint({ lat: -27.46061, lng: -58.98391 })).toEqual({
      lat: -27.4605,
      lng: -58.984,
    })
  })

  it('isWithinGeofence detecta puntos dentro/fuera de la bbox', () => {
    expect(isWithinGeofence({ lat: -27.4606, lng: -58.9839 })).toBe(true)
    expect(isWithinGeofence({ lat: -34.6037, lng: -58.3816 })).toBe(false)
  })

  it('isWithinGeofence cubre las 4 localidades y excluye Puerto Tirol y Corrientes Capital', () => {
    const inside = [
      { lat: -27.4511, lng: -58.9865 }, // Resistencia
      { lat: -27.4851, lng: -58.9309 }, // Barranqueras
      { lat: -27.4172, lng: -59.0342 }, // Fontana
      { lat: -27.5171, lng: -58.9405 }, // Puerto Vilelas
    ]
    for (const point of inside) {
      expect(isWithinGeofence(point)).toBe(true)
    }
    expect(isWithinGeofence({ lat: -27.3751, lng: -59.0875 })).toBe(false) // Puerto Tirol
    expect(isWithinGeofence({ lat: -27.4687, lng: -58.8312 })).toBe(false) // Corrientes Capital
  })
})

describe('shared schemas', () => {
  it('createReportSchema acepta payload válido', () => {
    const parsed = createReportSchema.parse({
      turnstileToken: 'tok',
      crime_type: 'robo_persona',
      stolen_item: 'celular',
      modus: 'a_pie',
      place_type: 'via_publica',
      offenders: '2',
      violence: 'sin_violencia',
      occurred_when: 'ayer',
      time_band: 'noche',
      denounced: 'no',
      lat: -27.4606,
      lng: -58.9839,
    })
    expect(parsed.crime_type).toBe('robo_persona')
  })

  it('createReportSchema rechaza lat/lng fuera de geocerca', () => {
    const result = createReportSchema.safeParse({
      turnstileToken: 'tok',
      crime_type: 'robo_persona',
      stolen_item: 'celular',
      modus: 'a_pie',
      place_type: 'via_publica',
      offenders: '2',
      violence: 'sin_violencia',
      occurred_when: 'ayer',
      time_band: 'noche',
      denounced: 'no',
      lat: -34.6037,
      lng: -58.3816,
    })
    expect(result.success).toBe(false)
  })

  it('reportFiltersSchema aplica defaults y valida tipos', () => {
    const parsed = reportFiltersSchema.parse({})
    expect(parsed.dias).toBe(30)
    expect(parsed.tipos).toEqual([])

    const parsed2 = reportFiltersSchema.parse({ dias: '7', tipos: [CRIME_TYPES[0]] })
    expect(parsed2.dias).toBe(7)
    expect(parsed2.tipos).toEqual(['robo_persona'])
  })
})
