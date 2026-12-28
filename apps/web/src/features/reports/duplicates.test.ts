import { describe, expect, it } from 'vitest'
import { distanceMeters, findNearDuplicates } from './duplicates.ts'
import type { PublicReport } from './reportsApi.ts'

const today = '2026-12-28'

function makeReport(overrides: Partial<PublicReport> = {}): PublicReport {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    lat: -27.4605,
    lng: -58.984,
    crime_type: 'robo_persona',
    stolen_item: 'celular',
    modus: 'a_pie',
    place_type: 'via_publica',
    offenders: '2',
    violence: 'sin_violencia',
    occurred_on: '2026-12-27',
    time_band: 'noche',
    denounced: 'no',
    source: 'citizen',
    source_url: null,
    confirmations: 0,
    weight: 0.5,
    ...overrides,
  }
}

const point = { lat: -27.4605, lng: -58.984 }

describe('findNearDuplicates', () => {
  it('encuentra reportes del mismo tipo a <= 100 m en las últimas 24 h, ordenados por distancia', () => {
    const far = makeReport({ id: 'far', lat: -27.462, lng: -58.984 })
    const close = makeReport({ id: 'close', lat: -27.4606, lng: -58.984 })
    const closest = makeReport({ id: 'closest', lat: point.lat, lng: point.lng })

    const result = findNearDuplicates([far, close, closest], point, 'robo_persona', today)
    expect(result.map((entry) => entry.report.id)).toEqual(['closest', 'close'])
    expect(result[0]?.distanceMeters).toBe(0)
    expect(result[1]?.distanceMeters).toBeLessThan(20)
  })

  it('excluye otro tipo de delito, fechas anteriores y puntos fuera del radio', () => {
    const reports = [
      makeReport({ id: 'other-type', crime_type: 'comercio' }),
      makeReport({ id: 'old', occurred_on: '2026-12-26' }),
      makeReport({ id: 'far', lat: -27.462 }),
    ]
    expect(findNearDuplicates(reports, point, 'robo_persona', today)).toEqual([])
  })

  it('respeta el radio de 100 m y devuelve vacío sin tipo seleccionado', () => {
    const inside = makeReport({ id: 'inside', lat: -27.4613 }) // ~89 m
    const outside = makeReport({ id: 'outside', lat: -27.4615 }) // ~111 m
    const result = findNearDuplicates([inside, outside], point, 'robo_persona', today)
    expect(result.map((entry) => entry.report.id)).toEqual(['inside'])
    expect(result[0]?.distanceMeters).toBeLessThanOrEqual(100)
    expect(findNearDuplicates([inside], point, '', today)).toEqual([])
  })

  it('distanceMeters calcula distancias razonables', () => {
    expect(distanceMeters(point, point)).toBe(0)
    const oneBlock = distanceMeters(point, { lat: -27.461, lng: -58.984 })
    expect(oneBlock).toBeGreaterThan(50)
    expect(oneBlock).toBeLessThan(120)
  })
})
