import { describe, expect, it, vi } from 'vitest'
import { buildReportsSearchParams, DEFAULT_REPORT_FILTERS, fetchReports } from './reportsApi.ts'

describe('reportsApi', () => {
  it('usa defaults con dias=30 y sin filtros opcionales', () => {
    expect(buildReportsSearchParams(DEFAULT_REPORT_FILTERS).toString()).toBe('dias=30')
  })

  it('serializa filtros como parametros de /api/reports', () => {
    const params = buildReportsSearchParams({
      dias: 7,
      tipos: ['robo_persona', 'comercio'],
      franja: 'noche',
      violencia: 'con_arma',
    })

    expect(params.toString()).toBe(
      'dias=7&tipos=robo_persona%2Ccomercio&franja=noche&violencia=con_arma',
    )
  })

  it('fetchReports llama /api/reports y devuelve la respuesta', async () => {
    const payload = { items: [], count: 0 }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(payload),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchReports(DEFAULT_REPORT_FILTERS)

    expect(fetchMock).toHaveBeenCalledWith('/api/reports?dias=30', { signal: undefined })
    expect(result).toEqual(payload)

    vi.unstubAllGlobals()
  })

  it('fetchReports lanza error cuando la API falla', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 })
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchReports(DEFAULT_REPORT_FILTERS)).rejects.toThrow(
      'No se pudieron cargar los reportes (500)',
    )

    vi.unstubAllGlobals()
  })
})
