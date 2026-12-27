import { describe, expect, it } from 'vitest'
import { reportFiltersSchema } from '@mapa/shared'
import { buildReportsSearchParams } from '../reports/reportsApi.ts'
import {
  buildViewStateParams,
  buildViewStateSearch,
  DEFAULT_VIEW_STATE,
  parseViewState,
  toReportFilters,
} from './urlFilters.ts'

/** Reproduce el parseo que hace GET /api/reports sobre la query string. */
function parseApiParams(params: URLSearchParams) {
  return reportFiltersSchema.safeParse({
    dias: params.get('dias') ?? undefined,
    tipos: (params.get('tipos') ?? '').split(',').filter(Boolean),
    franja: params.get('franja') ?? undefined,
    violencia: params.get('violencia') ?? undefined,
  })
}

describe('mapeo filtros ↔ URL ↔ parámetros de API', () => {
  it('usa los valores por defecto cuando no hay parámetros', () => {
    expect(parseViewState('')).toEqual(DEFAULT_VIEW_STATE)
    expect(parseViewState('?')).toEqual(DEFAULT_VIEW_STATE)
    expect(buildViewStateSearch(DEFAULT_VIEW_STATE)).toBe('?dias=30&vista=ambos')
  })

  it('parsea una URL completa y reproduce los parámetros de la API', () => {
    const search = '?dias=7&tipos=vehiculo,robo_persona&franja=noche&violencia=con_arma&vista=calor'
    const state = parseViewState(search)

    expect(state).toEqual({
      dias: 7,
      tipos: ['vehiculo', 'robo_persona'],
      franja: 'noche',
      violencia: 'con_arma',
      vista: 'calor',
    })

    const apiParams = buildReportsSearchParams(toReportFilters(state))
    expect(apiParams.toString()).toBe(
      'dias=7&tipos=vehiculo%2Crobo_persona&franja=noche&violencia=con_arma',
    )
    expect(apiParams.has('vista')).toBe(false)

    const parsedByApi = parseApiParams(apiParams)
    expect(parsedByApi.success).toBe(true)
    if (parsedByApi.success) expect(parsedByApi.data).toEqual(toReportFilters(state))
  })

  it('descarta valores inválidos en lugar de enviarlos a la API', () => {
    const state = parseViewState(
      '?dias=abc&tipos=robo_persona,no_existe&franja=madrugada&violencia=extrema&vista=raro',
    )
    expect(state).toEqual({
      dias: 30,
      tipos: ['robo_persona'],
      vista: 'ambos',
    })

    const apiParams = buildReportsSearchParams(toReportFilters(state))
    expect(apiParams.toString()).toBe('dias=30&tipos=robo_persona')
    expect(parseApiParams(apiParams).success).toBe(true)
  })

  it('rechaza días fuera de 1..365 y acepta el límite superior', () => {
    for (const raw of ['0', '-1', '366', '1.5', '']) {
      expect(parseViewState(`?dias=${raw}`).dias).toBe(30)
    }
    expect(parseViewState('?dias=1').dias).toBe(1)
    expect(parseViewState('?dias=365').dias).toBe(365)
  })

  it('deduplica y ordena tipos de forma canónica en la URL', () => {
    const state = parseViewState('?tipos=comercio,robo_persona,comercio')
    expect(state.tipos).toEqual(['comercio', 'robo_persona'])
    expect(buildViewStateParams(state).get('tipos')).toBe('robo_persona,comercio')
    expect(buildViewStateSearch(state)).toBe('?dias=30&tipos=robo_persona,comercio&vista=ambos')
  })

  it('hace round-trip: parsear la URL generada devuelve el mismo estado', () => {
    const original = {
      dias: 365,
      tipos: ['domicilio', 'otro'] as ('domicilio' | 'otro')[],
      franja: 'tarde' as const,
      violencia: 'sin_violencia' as const,
      vista: 'puntos' as const,
    }

    expect(parseViewState(buildViewStateSearch(original))).toEqual(original)
  })

  it('la URL de la vista no se filtra en los parámetros de /api/reports', () => {
    for (const vista of ['calor', 'puntos', 'ambos'] as const) {
      const apiParams = buildReportsSearchParams(toReportFilters({ ...DEFAULT_VIEW_STATE, vista }))
      expect(apiParams.toString()).toBe('dias=30')
      expect(parseApiParams(apiParams).success).toBe(true)
    }
  })
})
