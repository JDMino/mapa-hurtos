import { describe, expect, it } from 'vitest'
import { toReportsGeoJson } from './reportsGeoJson.ts'

describe('toReportsGeoJson', () => {
  it('convierte reportes publicos a GeoJSON con weight en properties', () => {
    const geojson = toReportsGeoJson([
      {
        id: '11111111-1111-4111-8111-111111111111',
        lat: -27.4605,
        lng: -58.984,
        crime_type: 'robo_persona',
        stolen_item: 'celular',
        modus: 'a_pie',
        place_type: 'via_publica',
        offenders: '2',
        violence: 'sin_violencia',
        occurred_on: '2026-12-20',
        time_band: 'noche',
        denounced: 'no',
        source: 'citizen',
        source_url: null,
        confirmations: 2,
        weight: 0.9,
      },
    ])

    expect(geojson.type).toBe('FeatureCollection')
    expect(geojson.features).toHaveLength(1)
    expect(geojson.features[0]).toMatchObject({
      type: 'Feature',
      properties: {
        id: '11111111-1111-4111-8111-111111111111',
        crime_type: 'robo_persona',
        weight: 0.9,
        confirmations: 2,
      },
      geometry: {
        type: 'Point',
        coordinates: [-58.984, -27.4605],
      },
    })
  })
})
