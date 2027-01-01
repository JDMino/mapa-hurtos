import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { sessionTokenHash } from '../lib/session.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const secret = 'secreto-de-sesion-de-prueba-largo-12345'
const adminId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-3333-4333-8333-333333333333'
const reportIdA = '44444444-4444-4444-8444-444444444444'
const unknownId = '77777777-7777-4777-8777-777777777777'
const email = 'admin@ejemplo.com'
const token = 'token-de-prueba-de-edicion-largo-1234567890'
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
        admin_note: 'Nota vieja',
        created_at: '2026-12-31T02:00:00.000Z',
      },
    ],
    audit: [],
  }
}

function makeFakeDb(state: FakeDbState) {
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ').replace(/\s+/g, ' ').trim()

    if (query.includes('select s.id, s.admin_id')) {
      return Promise.resolve(
        state.sessions.filter((s) => s.token_hash === values[0] && s.expires_at > new Date()),
      )
    }
    if (query.includes('update admin_sessions')) {
      return Promise.resolve([])
    }
    if (query.startsWith('select id, st_y(') && query.includes('from reports')) {
      const id = values[0] as string
      if (query.includes('for update')) {
        return Promise.resolve(state.reports.filter((row) => row.id === id))
      }
      return Promise.resolve(state.reports.filter((row) => row.id === id).slice(0, 1))
    }
    if (query.startsWith('update reports') && query.includes('returning')) {
      const id = values[14] as string
      const row = state.reports.find((item) => item.id === id)
      if (!row) return Promise.resolve([])
      row.lng = values[0] as number
      row.lat = values[1] as number
      row.crime_type = values[2] as string
      row.stolen_item = values[3] as string
      row.modus = values[4] as string
      row.place_type = values[5] as string
      row.offenders = values[6] as string
      row.violence = values[7] as string
      row.occurred_on = values[8] as string
      row.time_band = values[9] as string
      row.denounced = values[10] as string
      row.status = values[11] as string
      row.admin_note = values[12] as string | null
      return Promise.resolve([row])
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

const validUpdate = {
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
  admin_note: '  Nota editada  ',
  lat: -27.4603,
  lng: -58.9837,
}

function getReport(app: ReturnType<typeof createApp>, id: string, cookieValue?: string) {
  const headers: Record<string, string> = {}
  if (cookieValue) headers.cookie = cookieValue
  return app.request(`/api/admin/reports/${id}`, { headers })
}

function updateReport(
  app: ReturnType<typeof createApp>,
  id: string,
  body: unknown,
  cookieValue?: string,
) {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    origin,
  }
  if (cookieValue) headers.cookie = cookieValue
  return app.request(`/api/admin/reports/${id}`, {
    method: 'PUT',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('edición de reporte admin (F8.9)', () => {
  it('exige sesión y MFA completo para ver y editar', async () => {
    const state = makeState()
    const app = makeApp(state)

    const noSessionGet = await getReport(app, reportIdA)
    expect(noSessionGet.status).toBe(401)
    expect(await noSessionGet.json()).toEqual({ error: 'unauthorized' })

    const noSessionPut = await updateReport(app, reportIdA, validUpdate)
    expect(noSessionPut.status).toBe(401)

    const partialState = makeState()
    partialState.sessions[0]!.mfa_passed = false
    const partialApp = makeApp(partialState)

    const partialGet = await getReport(partialApp, reportIdA, cookie)
    expect(partialGet.status).toBe(403)
    expect(await partialGet.json()).toEqual({ error: 'mfa_required' })

    const partialPut = await updateReport(partialApp, reportIdA, validUpdate, cookie)
    expect(partialPut.status).toBe(403)
    expect(partialState.reports[0]!.status).toBe('pending')
    expect(partialState.audit).toHaveLength(0)
  })

  it('devuelve el reporte completo o 404 y valida el id', async () => {
    const state = makeState()
    const app = makeApp(state)

    const res = await getReport(app, reportIdA, cookie)
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({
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
      admin_note: 'Nota vieja',
      created_at: '2026-12-31T02:00:00.000Z',
    })
    expect(JSON.stringify(body)).not.toContain('reporter_hash')
    expect(JSON.stringify(body)).not.toContain(email)

    const invalidId = await getReport(app, 'no-es-uuid', cookie)
    expect(invalidId.status).toBe(400)
    expect(await invalidId.json()).toEqual({ error: 'invalid_id' })

    const notFound = await getReport(app, unknownId, cookie)
    expect(notFound.status).toBe(404)
    expect(await notFound.json()).toEqual({ error: 'not_found' })
  })

  it('rechaza cuerpos inválidos, fechas futuras y ubicaciones fuera de la zona', async () => {
    const state = makeState()
    const app = makeApp(state)

    const invalidId = await updateReport(app, 'no-es-uuid', validUpdate, cookie)
    expect(invalidId.status).toBe(400)
    expect(await invalidId.json()).toEqual({ error: 'invalid_id' })

    const badJson = await updateReport(app, reportIdA, '{', cookie)
    expect(badJson.status).toBe(400)
    expect(await badJson.json()).toEqual({ error: 'invalid_json' })

    for (const body of [
      { ...validUpdate, crime_type: 'invalido' },
      { ...validUpdate, status: 'invalido' },
      { ...validUpdate, occurred_on: '2026-02-31' },
      { ...validUpdate, admin_note: 'a'.repeat(501) },
      { ...validUpdate, lat: 'no-es-numero' },
      { ...validUpdate, lng: undefined },
    ]) {
      const res = await updateReport(app, reportIdA, body, cookie)
      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: 'invalid_body' })
    }

    const future = await updateReport(
      app,
      reportIdA,
      { ...validUpdate, occurred_on: '2099-01-01' },
      cookie,
    )
    expect(future.status).toBe(422)
    expect(await future.json()).toEqual({ error: 'invalid_date' })

    const outside = await updateReport(
      app,
      reportIdA,
      { ...validUpdate, lat: -34.6, lng: -58.4 },
      cookie,
    )
    expect(outside.status).toBe(422)
    expect(await outside.json()).toEqual({ error: 'outside_geofence' })

    expect(state.reports[0]!.status).toBe('pending')
    expect(state.reports[0]!.admin_note).toBe('Nota vieja')
    expect(state.audit).toHaveLength(0)
  })

  it('edita campos, estado y nota interna, ajusta la ubicación a la grilla y audita', async () => {
    const state = makeState()
    const app = makeApp(state)

    const res = await updateReport(app, reportIdA, validUpdate, cookie)
    expect(res.status).toBe(200)
    const updated = (await res.json()) as Record<string, unknown>
    expect(updated).toMatchObject({
      id: reportIdA,
      lat: -27.4605,
      lng: -58.9835,
      crime_type: 'comercio',
      stolen_item: 'dinero_billetera',
      modus: 'forzaron_acceso',
      place_type: 'comercio',
      offenders: '1',
      violence: 'sin_violencia',
      occurred_on: '2026-12-29',
      time_band: 'tarde',
      denounced: 'si',
      source: 'citizen',
      source_url: null,
      status: 'visible',
      confirmations: 0,
      flags: 3,
      admin_note: 'Nota editada',
      created_at: '2026-12-31T02:00:00.000Z',
    })
    expect(JSON.stringify(updated)).not.toContain('reporter_hash')
    expect(JSON.stringify(updated)).not.toContain(email)

    expect(state.reports[0]).toMatchObject({
      lat: -27.4605,
      lng: -58.9835,
      status: 'visible',
      admin_note: 'Nota editada',
    })
    expect(state.audit).toHaveLength(1)
    const audit = state.audit[0]!
    expect(audit.actor).toBe(adminId)
    expect(audit.action).toBe('update')
    expect(audit.table_name).toBe('reports')
    expect(audit.record_id).toBe(reportIdA)
    expect(JSON.parse(audit.old_data!)).toEqual({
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
      status: 'pending',
      admin_note: 'Nota vieja',
    })
    expect(JSON.parse(audit.new_data!)).toEqual({
      lat: -27.4605,
      lng: -58.9835,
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
    })
    expect(audit.old_data).not.toContain('reporter_hash')
    expect(audit.old_data).not.toContain(email)

    const cleared = await updateReport(
      app,
      reportIdA,
      { ...validUpdate, admin_note: '   ' },
      cookie,
    )
    expect(cleared.status).toBe(200)
    expect(((await cleared.json()) as Record<string, unknown>).admin_note).toBeNull()
    expect(state.audit).toHaveLength(2)
    expect(JSON.parse(state.audit[1]!.new_data!).admin_note).toBeNull()
  })

  it('devuelve 404 al editar un reporte inexistente', async () => {
    const state = makeState()
    const app = makeApp(state)

    const res = await updateReport(app, unknownId, validUpdate, cookie)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'not_found' })
    expect(state.audit).toHaveLength(0)
  })
})
