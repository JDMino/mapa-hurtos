import { describe, expect, it } from 'vitest'
import { GRAN_RESISTENCIA_BBOX } from '@mapa/shared'
import { createApp } from '../app.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'
import { createTurnstileVerifier } from '../lib/turnstile.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const reportId = '22222222-2222-4222-8222-222222222222'

const validBody = {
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
  lat: -27.46062,
  lng: -58.98394,
}

type SettingsRow = {
  reporting_enabled: boolean
  max_reports_per_day: number
  max_days_back: number
}

type FakeDbOptions = {
  settings?: Partial<SettingsRow> | null
  count?: number
  queries?: string[]
  lastValues?: { args: unknown[] }
}

function minusDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

function makeFakeDb(options: FakeDbOptions = {}) {
  const settings: SettingsRow = {
    reporting_enabled: true,
    max_reports_per_day: 5,
    max_days_back: 30,
    ...options.settings,
  }
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ')
    options.queries?.push(query)
    if (options.lastValues) options.lastValues.args = values
    if (query.includes('from app_settings')) {
      return Promise.resolve(options.settings === null ? [] : [settings])
    }
    if (query.includes('count(*)')) {
      return Promise.resolve([{ count: options.count ?? 0 }])
    }
    if (query.includes('insert into reports')) {
      return Promise.resolve([{ id: reportId }])
    }
    return Promise.resolve([])
  }) as unknown
  return fn as never
}

function makeApp(dbOptions: FakeDbOptions = {}, verifyTurnstile = async () => true) {
  return createApp({
    appOrigin: origin,
    db: makeFakeDb(dbOptions),
    hashPepper: pepper,
    verifyTurnstile,
  })
}

function postReport(app: ReturnType<typeof createApp>, body: unknown = validBody, ip?: string) {
  return app.request('/api/reports', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      ...(ip ? { 'x-forwarded-for': ip } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/reports', () => {
  it('crea un reporte con coordenadas ajustadas a la grilla y hash diario', async () => {
    const queries: string[] = []
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ queries, lastValues })

    const res = await postReport(app)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ id: reportId })

    const insert = queries.find((q) => q.includes('insert into reports'))
    expect(insert).toBeDefined()
    expect(lastValues.args).toEqual([
      -58.984, -27.4605, 'robo_persona', 'celular', 'a_pie', 'via_publica',
      '2', 'sin_violencia', minusDays(todayAr(), 1), 'noche', 'no',
      dailyIpHash(pepper, undefined, todayAr()),
    ])
  })

  it('rechaza enums inválidos sin consultar la base', async () => {
    const queries: string[] = []
    const app = makeApp({ queries })

    const res = await postReport(app, { ...validBody, crime_type: 'no_existe' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(queries).toEqual([])
  })

  it('rechaza coordenadas fuera de la geocerca con 422', async () => {
    const queries: string[] = []
    const app = makeApp({ queries })

    const res = await postReport(app, { ...validBody, lat: -27.9 })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'outside_geofence' })
    expect(queries.some((q) => q.includes('insert into reports'))).toBe(false)
  })

  it('rechaza por límite diario con 429 sin insertar', async () => {
    const queries: string[] = []
    const app = makeApp({ queries, count: 5 }, async () => {
      expect(queries.some((q) => q.includes('insert into reports'))).toBe(false)
      return true
    })

    const res = await postReport(app)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'rate_limited' })
  })

  it('devuelve 503 si los reportes están pausados, antes de validar Turnstile', async () => {
    const queries: string[] = []
    const app = makeApp(
      { queries, settings: { reporting_enabled: false } },
      async () => {
        throw new Error('no debería llamarse')
      },
    )

    const res = await postReport(app)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'reporting_paused' })
    expect(queries.some((q) => q.includes('count(*)'))).toBe(false)
  })

  it('rechaza si Turnstile falla', async () => {
    const app = makeApp({}, async () => false)
    const res = await postReport(app)
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'captcha_failed' })
  })

  it('rechaza fecha anterior al máximo permitido por app_settings', async () => {
    const app = makeApp({ settings: { max_days_back: 3 } })
    const res = await postReport(app, { ...validBody, occurred_when: 'hace_una_semana' })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'invalid_date' })
  })

  it.each([
    ['crime_type', 'delito_inexistente'],
    ['stolen_item', 'objeto_inexistente'],
    ['modus', 'modo_inexistente'],
    ['place_type', 'lugar_inexistente'],
    ['offenders', '99'],
    ['violence', 'violencia_inexistente'],
    ['occurred_when', 'hace_dos_anios'],
    ['time_band', 'madrugada'],
    ['denounced', 'quizas'],
    ['turnstileToken', ''],
  ] as const)('rechaza el campo %s con valor inválido', async (field, value) => {
    const queries: string[] = []
    const app = makeApp({ queries })
    const res = await postReport(app, { ...validBody, [field]: value })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(queries).toEqual([])
  })

  it.each([
    ['lat', GRAN_RESISTENCIA_BBOX.minLat - 0.001],
    ['lat', GRAN_RESISTENCIA_BBOX.maxLat + 0.001],
    ['lng', GRAN_RESISTENCIA_BBOX.minLng - 0.001],
    ['lng', GRAN_RESISTENCIA_BBOX.maxLng + 0.001],
  ] as const)('rechaza %s fuera de la geocerca con 422', async (field, value) => {
    const queries: string[] = []
    const app = makeApp({ queries })
    const res = await postReport(app, { ...validBody, [field]: value })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'outside_geofence' })
    expect(queries.some((q) => q.includes('insert into reports'))).toBe(false)
  })

  it.each([
    [-27.46062, -58.98394, -27.4605, -58.984],
    [-27.46013, -58.98437, -27.4600, -58.9845],
    [GRAN_RESISTENCIA_BBOX.minLat, GRAN_RESISTENCIA_BBOX.minLng, -27.545, -59.08],
  ])('ajusta la ubicación (%s, %s) a la grilla de 0,0005°', async (lat, lng, snapLat, snapLng) => {
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ lastValues })
    const res = await postReport(app, { ...validBody, lat, lng })
    expect(res.status).toBe(201)
    expect(lastValues.args[0]).toBe(snapLng)
    expect(lastValues.args[1]).toBe(snapLat)
  })

  it('permite reportar por debajo del límite y guarda un hash diario de 64 hex sin IP', async () => {
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ lastValues, count: 4 })
    const res = await postReport(app, {
      ...validBody,
      lat: GRAN_RESISTENCIA_BBOX.maxLat,
      lng: GRAN_RESISTENCIA_BBOX.maxLng,
    }, '127.0.0.1')

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ id: reportId })
    const hash = lastValues.args[11]
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).toBe(dailyIpHash(pepper, '127.0.0.1', todayAr()))
    expect(hash).not.toBe(dailyIpHash(pepper, '127.0.0.1', minusDays(todayAr(), 1)))
  })

  it('devuelve 503 si no existe la fila de app_settings', async () => {
    const app = makeApp({ settings: null })
    const res = await postReport(app)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'reporting_paused' })
  })

  it('rechaza JSON malformado con 400', async () => {
    const res = await createApp({ appOrigin: origin }).request('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_json' })
  })

  it('createTurnstileVerifier valida la respuesta de Cloudflare y falla cerrado', async () => {
    const calls: Array<{ url: string; body: string }> = []
    const okFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), body: String(init?.body ?? '') })
      return Response.json({ success: true, hostname: 'example.com' })
    }) as typeof fetch
    const verify = createTurnstileVerifier('secreto-de-prueba', okFetch)

    expect(await verify('XXXX.DUMMY.TOKEN.XXXX', '127.0.0.1')).toBe(true)
    expect(calls[0]?.url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
    expect(calls[0]?.body).toContain('secret=secreto-de-prueba')
    expect(calls[0]?.body).toContain('response=XXXX.DUMMY.TOKEN.XXXX')
    expect(calls[0]?.body).toContain('remoteip=127.0.0.1')

    const failFetch = (async () => Response.json({ success: false })) as typeof fetch
    expect(await createTurnstileVerifier('secreto', failFetch)('bad', undefined)).toBe(false)
    const errorFetch = (async () => {
      throw new Error('network down')
    }) as typeof fetch
    expect(await createTurnstileVerifier('secreto', errorFetch)('token', undefined)).toBe(false)
  })
})
