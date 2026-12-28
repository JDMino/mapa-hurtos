import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CreateReportInput } from '@mapa/shared'
import { CreateReportError, createReport, reportErrorMessage } from './createReportApi.ts'

const payload: CreateReportInput = {
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
  crime_type: 'robo_persona',
  stolen_item: 'celular',
  modus: 'a_pie',
  place_type: 'via_publica',
  offenders: '2',
  violence: 'sin_violencia',
  occurred_when: 'ayer',
  time_band: 'noche',
  denounced: 'no',
  lat: -27.4605,
  lng: -58.984,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('createReportApi', () => {
  it('envía POST /api/reports y devuelve el id creado', async () => {
    const fn = stubFetch(201, { id: '22222222-2222-4222-8222-222222222222' })
    const result = await createReport(payload)

    expect(result).toEqual({ id: '22222222-2222-4222-8222-222222222222' })
    expect(fn).toHaveBeenCalledWith('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  })

  it.each([
    [429, 'rate_limited', 'límite diario'],
    [503, 'reporting_paused', 'pausados'],
    [422, 'outside_geofence', 'fuera de Gran Resistencia'],
    [422, 'invalid_date', 'fuera del período'],
    [403, 'captcha_failed', 'seguridad del formulario'],
  ] as const)('mapea %i %s a un mensaje claro', async (status, code, text) => {
    stubFetch(status, { error: code })

    await expect(createReport(payload)).rejects.toMatchObject({ code, status })
    expect(reportErrorMessage(code)).toContain(text)
  })

  it('detecta fallos de red sin mostrar detalles técnicos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )

    await expect(createReport(payload)).rejects.toBeInstanceOf(CreateReportError)
    await expect(createReport(payload)).rejects.toMatchObject({ code: 'network_error', status: 0 })
    expect(reportErrorMessage('network_error')).toContain('conectar')
  })

  it('falla cerrado ante códigos desconocidos o respuestas sin JSON', async () => {
    stubFetch(500, { error: 'detalle_interno_secreto' })
    await expect(createReport(payload)).rejects.toMatchObject({
      code: 'internal_error',
      status: 500,
    })

    vi.stubGlobal('fetch', vi.fn(async () => new Response('not json', { status: 502 })))
    await expect(createReport(payload)).rejects.toMatchObject({
      code: 'internal_error',
      status: 502,
    })
    expect(reportErrorMessage('internal_error')).not.toContain('secreto')
  })
})
