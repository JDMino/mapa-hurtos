import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { sessionTokenHash } from '../lib/session.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const secret = 'secreto-de-sesion-de-prueba-largo-12345'
const adminId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-3333-4333-8333-333333333333'
const reportIdA = '44444444-4444-4444-8444-444444444444'
const reportIdB = '55555555-5555-4555-8555-555555555555'
const reportIdC = '66666666-6666-4666-8666-666666666666'
const email = 'admin@ejemplo.com'
const token = 'token-de-prueba-de-moderacion-largo-1234567890'
const cookie = `mapa_admin_session=${token}`

type SessionRow = {
  id: string
  admin_id: string
  email: string
  totp_enabled: boolean
  mfa_passed: boolean
  token_hash: string
  expires_at: Date
  last_seen: Date
}

type ReportRow = {
  id: string
  lat: number
  lng: number
  crime_type: string
  stolen_item: string
  modus: string
  place_type: string
  offenders: string
  violence: string
  occurred_on: string
  time_band: string
  denounced: string
  source: string
  source_url: string | null
  status: string
  confirmations: number
  flags: number
  admin_note: string | null
  created_at: string
}

type AuditInsert = {
  actor: string
  action: string
  table_name: string
  record_id: string
  old_data: string | null
  new_data: string | null
}

type FakeDbState = {
  sessions: SessionRow[]
  reports: ReportRow[]
  audit: AuditInsert[]
  queries: string[]
}

function makeState(): FakeDbState {
  return {
    sessions: [
      {
        id: sessionId,
        admin_id: adminId,
        email,
        totp_enabled: true,
        mfa_passed: true,
        token_hash: sessionTokenHash(token, secret),
        expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000),
        last_seen: new Date(),
      },
    ],
    reports: [
      {
        id: reportIdA,
        lat: -27.46,
        lng: -58.98,
        crime_type: 'robo_persona',
        stolen_item: 'celular',
        modus: 'a_pie',
        place_type: 'via_publica',
        offenders: '2',
        violence: 'con_arma',
        occurred_on: '2026-12-30',
        time_band: 'noche',
        denounced: 'no',
        source: 'citizen',
        source_url: null,
        status: 'pending',
        confirmations: 0,
        flags: 3,
        admin_note: null,
        created_at: '2026-12-31T02:00:00.000Z',
      },
      {
        id: reportIdB,
        lat: -27.47,
        lng: -58.99,
        crime_type: 'comercio',
        stolen_item: 'dinero_billetera',
        modus: 'forzaron_acceso',
        place_type: 'comercio',
        offenders: 'no_sabe',
        violence: 'sin_violencia',
        occurred_on: '2026-12-29',
        time_band: 'tarde',
        denounced: 'si',
        source: 'press',
        source_url: 'https://example.com/nota',
        status: 'pending',
        confirmations: 1,
        flags: 4,
        admin_note: 'Revisar nota',
        created_at: '2026-12-30T02:00:00.000Z',
      },
      {
        id: reportIdC,
        lat: -27.45,
        lng: -58.97,
        crime_type: 'vehiculo',
        stolen_item: 'moto',
        modus: 'otro',
        place_type: 'via_publica',
        offenders: '1',
        violence: 'sin_violencia',
        occurred_on: '2026-12-28',
        time_band: 'manana',
        denounced: 'no',
        source: 'citizen',
        source_url: null,
        status: 'visible',
        confirmations: 2,
        flags: 0,
        admin_note: null,
        created_at: '2026-12-29T02:00:00.000Z',
      },
    ],
    audit: [],
    queries: [],
  }
}

function filterReports(reports: ReportRow[], values: unknown[]): ReportRow[] {
  const status = values[0] as string | null
  const crimeType = values[2] as string | null
  const source = values[4] as string | null
  const from = values[6] as string | null
  const to = values[8] as string | null
  const search = values[10] as string | null
  return reports
    .filter((r) => status === null || r.status === status)
    .filter((r) => crimeType === null || r.crime_type === crimeType)
    .filter((r) => source === null || r.source === source)
    .filter((r) => from === null || r.occurred_on >= from)
    .filter((r) => to === null || r.occurred_on <= to)
    .filter((r) => search === null || r.id.toLowerCase().includes(search))
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
}

function makeFakeDb(state: FakeDbState) {
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ').replace(/\s+/g, ' ').trim()
    state.queries.push(query)

    if (query.includes('select s.id, s.admin_id')) {
      return Promise.resolve(
        state.sessions.filter((s) => s.token_hash === values[0] && s.expires_at > new Date()),
      )
    }
    if (query.includes('update admin_sessions')) {
      return Promise.resolve([])
    }
    if (query.startsWith('select id, status::text as status from reports')) {
      const ids = values[0] as string[]
      return Promise.resolve(
        state.reports.filter((r) => ids.includes(r.id)).map((r) => ({ id: r.id, status: r.status })),
      )
    }
    if (query.startsWith('update reports set status =')) {
      const ids = values[2] as string[]
      const nextStatus = values[0] as string
      const rows = state.reports.filter((r) => ids.includes(r.id))
      for (const row of rows) row.status = nextStatus
      return Promise.resolve(rows.map((r) => ({ id: r.id })))
    }
    if (query.startsWith('insert into admin_audit_log')) {
      state.audit.push({
        actor: values[0] as string,
        action: values[1] as string,
        table_name: values[2] as string,
        record_id: values[3] as string,
        old_data: values[4] as string | null,
        new_data: values[5] as string | null,
      })
      return Promise.resolve([])
    }
    if (query.startsWith('select count(*)::int as total from reports')) {
      return Promise.resolve([{ total: filterReports(state.reports, values).length }])
    }
    if (query.startsWith('select id, st_y(') && query.includes('from reports')) {
      const filtered = filterReports(state.reports, values)
      const limit = values[12] as number
      const offset = values[13] as number
      return Promise.resolve(filtered.slice(offset, offset + limit))
    }
    return Promise.resolve([])
  }) as never

  return Object.assign(fn, { begin: (cb: (tx: unknown) => unknown) => cb(fn) })
}

function makeApp(state: FakeDbState) {
  return createApp({
    appOrigin: origin,
    db: makeFakeDb(state) as never,
    hashPepper: pepper,
    sessionSecret: secret,
    secureCookie: false,
  })
}

function listReports(
  app: ReturnType<typeof createApp>,
  query = '?status=pending&pageSize=100',
  cookieValue?: string,
) {
  const headers: Record<string, string> = {}
  if (cookieValue) headers.cookie = cookieValue
  return app.request(`/api/admin/reports${query}`, { headers })
}

function updateStatuses(
  app: ReturnType<typeof createApp>,
  body: unknown,
  cookieValue: string = cookie,
) {
  return app.request('/api/admin/reports/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, cookie: cookieValue },
    body: JSON.stringify(body),
  })
}

type ListBody = {
  items: Array<Record<string, unknown>>
  total: number
  page: number
  pageSize: number
  totalPages: number
}

describe('listado y moderación admin de reportes (F8.7/F8.8)', () => {
  it('exige sesión y MFA completo para listar y moderar', async () => {
    const state = makeState()
    const app = makeApp(state)

    const noSessionList = await listReports(app)
    expect(noSessionList.status).toBe(401)
    expect(await noSessionList.json()).toEqual({ error: 'unauthorized' })

    const noSessionUpdate = await updateStatuses(app, { ids: [reportIdA], status: 'visible' }, '')
    expect(noSessionUpdate.status).toBe(401)

    const partialState = makeState()
    partialState.sessions[0]!.mfa_passed = false
    const partial = await listReports(makeApp(partialState), '?status=pending', cookie)
    expect(partial.status).toBe(403)
    expect(await partial.json()).toEqual({ error: 'mfa_required' })

    const partialUpdate = await updateStatuses(
      makeApp(partialState),
      { ids: [reportIdA], status: 'visible' },
    )
    expect(partialUpdate.status).toBe(403)
    expect(state.reports.find((r) => r.id === reportIdA)?.status).toBe('pending')
  })

  it('lista por estado con ubicación, paginación y sin campos internos', async () => {
    const state = makeState()
    const app = makeApp(state)

    const res = await listReports(app, '?status=pending&pageSize=100', cookie)
    expect(res.status).toBe(200)
    const body = (await res.json()) as ListBody
    expect(body).toMatchObject({ total: 2, page: 1, pageSize: 100, totalPages: 1 })
    expect(body.items.map((item) => item.id)).toEqual([reportIdA, reportIdB])
    expect(body.items[0]).toMatchObject({
      id: reportIdA,
      lat: -27.46,
      lng: -58.98,
      crime_type: 'robo_persona',
      status: 'pending',
      flags: 3,
    })

    const raw = JSON.stringify(body)
    expect(raw).not.toContain('reporter_hash')
    expect(raw).not.toContain(email)

    for (const query of [
      '?status=otro',
      '?tipo=invalido',
      '?source=invalido',
      '?from=2026-02-31',
      '?to=31-12-2026',
      '?page=0',
      '?pageSize=101',
      '?pageSize=abc',
      `?q=${'a'.repeat(37)}`,
    ]) {
      const invalid = await listReports(app, query, cookie)
      expect(invalid.status, query).toBe(400)
      expect(await invalid.json()).toEqual({ error: 'invalid_query' })
    }
  })

  it('filtra por tipo, fuente, rango de fechas y búsqueda por ID, y pagina', async () => {
    const state = makeState()
    const app = makeApp(state)

    const byType = (await (await listReports(app, '?tipo=comercio', cookie)).json()) as ListBody
    expect(byType.total).toBe(1)
    expect(byType.items.map((item) => item.id)).toEqual([reportIdB])

    const bySource = (await (await listReports(app, '?source=press', cookie)).json()) as ListBody
    expect(bySource.total).toBe(1)
    expect(bySource.items[0]!.id).toBe(reportIdB)

    const combined = (await (
      await listReports(app, '?status=visible&source=citizen', cookie)
    ).json()) as ListBody
    expect(combined.total).toBe(1)
    expect(combined.items[0]!.id).toBe(reportIdC)

    const byDate = (await (
      await listReports(app, '?from=2026-12-29&to=2026-12-30', cookie)
    ).json()) as ListBody
    expect(byDate.total).toBe(2)
    expect(byDate.items.map((item) => item.id)).toEqual([reportIdA, reportIdB])

    const byId = (await (
      await listReports(app, `?q=${reportIdB.slice(0, 8).toUpperCase()}`, cookie)
    ).json()) as ListBody
    expect(byId.total).toBe(1)
    expect(byId.items[0]!.id).toBe(reportIdB)

    const noMatch = (await (
      await listReports(app, '?q=ffffffff', cookie)
    ).json()) as ListBody
    expect(noMatch).toMatchObject({ total: 0, totalPages: 0, items: [] })

    const page1 = (await (
      await listReports(app, '?pageSize=1&page=1', cookie)
    ).json()) as ListBody
    expect(page1).toMatchObject({ total: 3, page: 1, pageSize: 1, totalPages: 3 })
    expect(page1.items[0]!.id).toBe(reportIdA)

    const page2 = (await (
      await listReports(app, '?pageSize=1&page=2', cookie)
    ).json()) as ListBody
    expect(page2.items[0]!.id).toBe(reportIdB)

    const page3 = (await (
      await listReports(app, '?pageSize=1&page=3', cookie)
    ).json()) as ListBody
    expect(page3.items[0]!.id).toBe(reportIdC)
  })

  it('rechaza cuerpos inválidos en el cambio de estado en lote', async () => {
    const state = makeState()
    const app = makeApp(state)

    const empty = await updateStatuses(app, { ids: [], status: 'visible' })
    expect(empty.status).toBe(400)
    expect(await empty.json()).toEqual({ error: 'invalid_body' })

    const badStatus = await updateStatuses(app, { ids: [reportIdA], status: 'pending' })
    expect(badStatus.status).toBe(400)

    const badId = await updateStatuses(app, { ids: ['no-es-uuid'], status: 'visible' })
    expect(badId.status).toBe(400)

    const tooMany = await updateStatuses(app, {
      ids: Array.from(
        { length: 101 },
        (_, i) => `44444444-4444-4444-8444-${String(i).padStart(12, '0')}`,
      ),
      status: 'visible',
    })
    expect(tooMany.status).toBe(400)

    const res = await app.request('/api/admin/reports/status', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, cookie },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_json' })
    expect(state.audit).toHaveLength(0)
    expect(state.reports.find((r) => r.id === reportIdA)?.status).toBe('pending')
  })

  it('aprueba en lote y audita cada reporte con estado anterior y nuevo', async () => {
    const state = makeState()
    const app = makeApp(state)

    const res = await updateStatuses(app, { ids: [reportIdA, reportIdB, reportIdA], status: 'visible' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ updated: 2, ids: [reportIdA, reportIdB] })

    expect(state.reports.find((r) => r.id === reportIdA)?.status).toBe('visible')
    expect(state.reports.find((r) => r.id === reportIdB)?.status).toBe('visible')
    expect(state.audit).toHaveLength(2)
    for (const entry of state.audit) {
      expect(entry.actor).toBe(adminId)
      expect(entry.action).toBe('status')
      expect(entry.table_name).toBe('reports')
      expect(JSON.parse(entry.old_data!)).toEqual({ status: 'pending' })
      expect(JSON.parse(entry.new_data!)).toEqual({ status: 'visible' })
    }

    const notFound = await updateStatuses(app, {
      ids: ['77777777-7777-4777-8777-777777777777'],
      status: 'hidden',
    })
    expect(notFound.status).toBe(404)
    expect(await notFound.json()).toEqual({ error: 'not_found' })
  })
})
