import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const reportId = '22222222-2222-4222-8222-222222222222'
const clientIp = '203.0.113.66'
const validBody = { kind: 'confirm', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }

type VoteSettingsRow = {
  voting_enabled: boolean
  max_votes_per_day: number
}

type FakeDbOptions = {
  settings?: Partial<VoteSettingsRow> | null
  count?: number
  reportVisible?: boolean
  insertSucceeds?: boolean
  queries?: string[]
  lastValues?: { args: unknown[] }
}

function makeFakeDb(options: FakeDbOptions = {}) {
  const settings: VoteSettingsRow = {
    voting_enabled: true,
    max_votes_per_day: 30,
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
    if (query.includes('from reports where id')) {
      return Promise.resolve(options.reportVisible === false ? [] : [{ id: reportId }])
    }
    if (query.includes('insert into report_votes')) {
      return Promise.resolve(options.insertSucceeds === false ? [] : [{ report_id: reportId }])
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

function postVote(
  app: ReturnType<typeof createApp>,
  body: unknown = validBody,
  id = reportId,
  ip = clientIp,
) {
  return app.request(`/api/reports/${id}/vote`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/reports/:id/vote', () => {
  it('registra un voto con hash diario sin guardar la IP', async () => {
    const queries: string[] = []
    const lastValues: { args: unknown[] } = { args: [] }
    const app = makeApp({ queries, lastValues })

    const res = await postVote(app)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })

    expect(queries.some((q) => q.includes('on conflict (report_id, voter_hash) do nothing'))).toBe(
      true,
    )
    expect(lastValues.args).toEqual([
      reportId,
      'confirm',
      dailyIpHash(pepper, clientIp, todayAr()),
    ])
    const insertedHash = lastValues.args[2]
    expect(insertedHash).toMatch(/^[0-9a-f]{64}$/)
    expect(insertedHash).not.toContain(clientIp)
  })

  it('devuelve 503 voting_paused si los votos están pausados, antes de Turnstile', async () => {
    const queries: string[] = []
    const app = makeApp(
      { queries, settings: { voting_enabled: false } },
      async () => {
        throw new Error('no debería llamarse')
      },
    )

    const res = await postVote(app)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'voting_paused' })
    expect(queries.some((q) => q.includes('count(*)'))).toBe(false)
  })

  it('devuelve 503 si no existe la fila de app_settings', async () => {
    const app = makeApp({ settings: null })
    const res = await postVote(app)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ error: 'voting_paused' })
  })

  it('rechaza si Turnstile falla con 403', async () => {
    const app = makeApp({}, async () => false)
    const res = await postVote(app)
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'captcha_failed' })
  })

  it('aplica el límite diario con 429 sin insertar', async () => {
    const queries: string[] = []
    const app = makeApp({ queries, count: 30 })

    const res = await postVote(app)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'rate_limited' })
    expect(queries.some((q) => q.includes('insert into report_votes'))).toBe(false)
  })

  it('devuelve 404 si el reporte no existe o no está visible', async () => {
    const queries: string[] = []
    const app = makeApp({ queries, reportVisible: false })

    const res = await postVote(app)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'report_not_found' })
    expect(queries.some((q) => q.includes('insert into report_votes'))).toBe(false)
  })

  it('devuelve 409 si ya existe un voto de la misma huella para ese reporte', async () => {
    const app = makeApp({ insertSucceeds: false })
    const res = await postVote(app)
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'already_voted' })
  })

  it.each([
    ['kind', 'no_existe'],
    ['turnstileToken', ''],
  ] as const)('rechaza el campo %s inválido con 400 sin consultar la base', async (field, value) => {
    const queries: string[] = []
    const app = makeApp({ queries })
    const res = await postVote(app, { ...validBody, [field]: value })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(queries).toEqual([])
  })

  it('rechaza un id que no es UUID con 400', async () => {
    const queries: string[] = []
    const app = makeApp({ queries })
    const res = await postVote(app, validBody, 'no-es-uuid')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(queries).toEqual([])
  })

  it('rechaza JSON malformado con 400', async () => {
    const res = await createApp({ appOrigin: origin }).request(`/api/reports/${reportId}/vote`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_json' })
  })
})
