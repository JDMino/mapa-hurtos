import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const reportId = '22222222-2222-4222-8222-222222222222'
const clientIp = '203.0.113.70'
const validBody = {
  report_id: reportId,
  reason: 'datos_incorrectos',
  contact_email: 'vecino@example.com',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
}

type FakeDbOptions = {
  settings?: { max_votes_per_day: number } | null
  count?: number
  reportVisible?: boolean
  queries?: string[]
  lastValues?: { args: unknown[] }
}

function makeFakeDb(options: FakeDbOptions = {}) {
  const settings = { max_votes_per_day: 30, ...options.settings }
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
    if (query.includes('from reports where id')) {
      return Promise.resolve(options.reportVisible === false ? [] : [{ id: reportId }])
    }
    if (query.includes('insert into takedown_requests')) {
      return Promise.resolve([])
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

function postTakedown(
  app: ReturnType<typeof createApp>,
  body: unknown = validBody,
  ip = clientIp,
) {
  return app.request('/api/takedowns', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/takedowns', () => {
  it('guarda la solicitud con email opcional y solo el hash diario', async () => {
    const queries: string[] = []
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ queries, lastValues })

    const res = await postTakedown(app)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })

    expect(lastValues.args).toEqual([
      reportId,
      'datos_incorrectos',
      'vecino@example.com',
      dailyIpHash(pepper, clientIp, todayAr()),
    ])
    const insertedHash = lastValues.args[3]
    expect(insertedHash).toMatch(/^[0-9a-f]{64}$/)
    expect(insertedHash).not.toContain(clientIp)
  })

  it('permite solicitar baja sin reporte ni email', async () => {
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ lastValues })
    const res = await postTakedown(app, {
      reason: 'otro',
      turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
    })

    expect(res.status).toBe(201)
    expect(lastValues.args).toEqual([
      null,
      'otro',
      null,
      dailyIpHash(pepper, clientIp, todayAr()),
    ])
  })

  it('rechaza si Turnstile falla con 403', async () => {
    const queries: string[] = []
    const app = makeApp({ queries }, async () => false)

    const res = await postTakedown(app)
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'captcha_failed' })
    expect(queries.some((q) => q.includes('insert into takedown_requests'))).toBe(false)
  })

  it('aplica el límite diario con 429 sin insertar', async () => {
    const queries: string[] = []
    const app = makeApp({ queries, count: 30 })

    const res = await postTakedown(app)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'rate_limited' })
    expect(queries.some((q) => q.includes('insert into takedown_requests'))).toBe(false)
  })

  it('devuelve 404 si el reporte indicado no existe o no está visible', async () => {
    const queries: string[] = []
    const app = makeApp({ queries, reportVisible: false })

    const res = await postTakedown(app)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'report_not_found' })
    expect(queries.some((q) => q.includes('insert into takedown_requests'))).toBe(false)
  })

  it.each([
    ['reason', 'no_existe'],
    ['contact_email', 'no-es-email'],
    ['turnstileToken', ''],
    ['report_id', 'no-es-uuid'],
  ] as const)('rechaza el campo %s inválido con 400 sin consultar la base', async (field, value) => {
    const queries: string[] = []
    const app = makeApp({ queries })
    const res = await postTakedown(app, { ...validBody, [field]: value })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(queries).toEqual([])
  })

  it('rechaza JSON malformado con 400', async () => {
    const res = await createApp({ appOrigin: origin }).request('/api/takedowns', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_json' })
  })
})
