import { afterEach, describe, expect, it, vi } from 'vitest'
import { TakedownError, submitTakedown, takedownErrorMessage } from './takedownApi.ts'

const validInput = {
  reason: 'datos_incorrectos' as const,
  contact_email: 'vecino@example.com',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
}

function mockFetch(response: { ok: boolean; status: number; body?: unknown }) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.status,
    json: async () => response.body ?? {},
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('submitTakedown', () => {
  it('envía la solicitud a /api/takedowns con el cuerpo validado', async () => {
    const fetchMock = mockFetch({ ok: true, status: 201, body: { ok: true } })

    await expect(submitTakedown(validInput)).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith('/api/takedowns', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validInput),
    })
  })

  it('permite omitir report_id y contact_email', async () => {
    const fetchMock = mockFetch({ ok: true, status: 201, body: { ok: true } })
    const input = { reason: 'otro' as const, turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }

    await expect(submitTakedown(input)).resolves.toBeUndefined()
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify(input))
  })

  it('traduce los códigos de error de la API', async () => {
    mockFetch({ ok: false, status: 429, body: { error: 'rate_limited' } })

    await expect(submitTakedown(validInput)).rejects.toMatchObject({
      name: 'TakedownError',
      code: 'rate_limited',
      status: 429,
    })
    expect(takedownErrorMessage('rate_limited')).toContain('límite diario')
  })

  it('usa un mensaje claro si falla la conexión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    await expect(submitTakedown(validInput)).rejects.toBeInstanceOf(TakedownError)
    expect(takedownErrorMessage('network_error')).toContain('No se pudo conectar')
  })

  it('no expone detalles técnicos ante un error desconocido', async () => {
    mockFetch({ ok: false, status: 500, body: { error: 'stack_trace_interno' } })

    await expect(submitTakedown(validInput)).rejects.toMatchObject({
      code: 'internal_error',
      status: 500,
    })
    expect(takedownErrorMessage('internal_error')).toContain('No se pudo enviar')
  })
})
