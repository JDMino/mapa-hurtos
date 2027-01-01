import { describe, expect, it } from 'vitest'
import { buildAdminReportsSearchParams } from './adminApi.ts'

describe('buildAdminReportsSearchParams', () => {
  it('omite filtros vacíos y conserva los aplicados', () => {
    const params = buildAdminReportsSearchParams({
      status: 'pending',
      tipo: 'comercio',
      source: 'press',
      from: '2026-12-01',
      to: '2026-12-31',
      q: '  44444444  ',
      page: 2,
      pageSize: 20,
    })

    expect(Object.fromEntries(params)).toEqual({
      status: 'pending',
      tipo: 'comercio',
      source: 'press',
      from: '2026-12-01',
      to: '2026-12-31',
      q: '44444444',
      page: '2',
      pageSize: '20',
    })
  })

  it('devuelve parámetros vacíos si no hay filtros ni paginación', () => {
    expect(buildAdminReportsSearchParams({}).toString()).toBe('')
    expect(
      buildAdminReportsSearchParams({ status: undefined, tipo: undefined, q: '   ' }).toString(),
    ).toBe('')
  })
})
