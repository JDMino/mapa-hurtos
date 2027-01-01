import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AdminApiError,
  buildAdminReportsSearchParams,
  getAdminReport,
  normalizeAdminNote,
  updateAdminReport,
  type AdminReportUpdateInput,
} from './adminApi.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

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

describe('edición de reportes admin (F8.9)', () => {
  const reportId = '44444444-4444-4444-8444-444444444444'
  const payload: AdminReportUpdateInput = {
    crime_type: 'comercio',
    stolen_item: 'dinero_billetera',
    modus: 'forzaron_acceso',
    place_type: 'comercio',
    offenders: '1',
    violence: 'sin_violencia',
    occurred_on: '2026-12-29',
    time_band: 'tarde',
    denounced: 'si',
    status: 'visible',
    admin_note: 'Nota editada',
    lat: -27.4605,
    lng: -58.9835,
  }

  it('normaliza la nota interna vacía a null y recorta espacios', () => {
    expect(normalizeAdminNote('')).toBeNull()
    expect(normalizeAdminNote('   ')).toBeNull()
    expect(normalizeAdminNote('  Nota interna  ')).toBe('Nota interna')
  })

  it('obtiene un reporte por id codificando el parámetro', async () => {
    const fn = vi.fn(async () => Response.json({ id: reportId }, { status: 200 }))
    vi.stubGlobal('fetch', fn)

    const result = await getAdminReport('abc/123')

    expect(result).toEqual({ id: reportId })
    expect(fn).toHaveBeenCalledWith('/api/admin/reports/abc%2F123', {
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
    })
  })

  it('envía PUT con los campos editados y devuelve el reporte actualizado', async () => {
    const fn = vi.fn(async () => Response.json({ id: reportId, ...payload }, { status: 200 }))
    vi.stubGlobal('fetch', fn)

    const result = await updateAdminReport(reportId, payload)

    expect(result).toMatchObject({ id: reportId, ...payload })
    expect(fn).toHaveBeenCalledWith(`/api/admin/reports/${reportId}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  })

  it('propaga el error de la API con su código', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ error: 'outside_geofence' }, { status: 422 })),
    )

    await expect(updateAdminReport(reportId, payload)).rejects.toMatchObject({
      status: 422,
      code: 'outside_geofence',
    })
    await expect(updateAdminReport(reportId, payload)).rejects.toBeInstanceOf(AdminApiError)
  })
})
