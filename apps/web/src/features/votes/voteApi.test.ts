import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  readLocalVote,
  saveLocalVote,
  submitVote,
  voteErrorMessage,
  VoteError,
} from './voteApi.ts'

const reportId = '22222222-2222-4222-8222-222222222222'

function stubFetch(response: Response | Error) {
  const fn = vi.fn(async () => {
    if (response instanceof Error) throw response
    return response
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('submitVote', () => {
  it('envía kind y turnstileToken a la ruta del reporte', async () => {
    const fetchMock = stubFetch(Response.json({ ok: true }, { status: 201 }))

    await expect(submitVote(reportId, 'flag', 'XXXX.DUMMY.TOKEN.XXXX')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(`/api/reports/${reportId}/vote`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'flag', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }),
    })
  })

  it('codifica el id en la URL', async () => {
    const fetchMock = stubFetch(Response.json({ ok: true }, { status: 201 }))
    await submitVote('id con espacio', 'confirm', 'token')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/reports/id%20con%20espacio/vote',
      expect.anything(),
    )
  })

  it.each([
    ['voting_paused', 503, 'Los votos están pausados'],
    ['rate_limited', 429, 'Llegaste al límite diario'],
    ['already_voted', 409, 'Ya votaste este reporte'],
    ['report_not_found', 404, 'ya no está disponible'],
    ['captcha_failed', 403, 'No se pudo verificar'],
  ] as const)('lanza VoteError con código %s', async (code, status, messagePart) => {
    stubFetch(Response.json({ error: code }, { status }))
    await expect(submitVote(reportId, 'confirm', 'token')).rejects.toMatchObject({
      code,
      status,
    })
    expect(voteErrorMessage(code)).toContain(messagePart)
  })

  it('usa internal_error para códigos desconocidos y network_error si falla fetch', async () => {
    stubFetch(Response.json({ error: 'algo_raro' }, { status: 500 }))
    await expect(submitVote(reportId, 'confirm', 'token')).rejects.toBeInstanceOf(VoteError)
    await expect(submitVote(reportId, 'confirm', 'token')).rejects.toMatchObject({
      code: 'internal_error',
      status: 500,
    })

    stubFetch(new Error('sin conexión'))
    await expect(submitVote(reportId, 'confirm', 'token')).rejects.toMatchObject({
      code: 'network_error',
      status: 0,
    })
  })
})

describe('almacenamiento local del voto (solo UX)', () => {
  it('guarda y lee el tipo de voto por reporte', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
      },
    })

    expect(readLocalVote(reportId)).toBeNull()
    saveLocalVote(reportId, 'confirm')
    expect(readLocalVote(reportId)).toBe('confirm')
    expect(store.get(`mapa:vote:${reportId}`)).toBe('confirm')
  })

  it('ignora valores inválidos y errores del navegador', () => {
    const store = new Map<string, string>([[`mapa:vote:${reportId}`, 'otro']])
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: () => {
          throw new Error('bloqueado')
        },
      },
    })

    expect(readLocalVote(reportId)).toBeNull()
    expect(() => saveLocalVote(reportId, 'flag')).not.toThrow()
  })
})
