import 'dotenv/config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { createApp } from '../apps/api/src/app.ts'
import { sessionTokenHash } from '../apps/api/src/lib/session.ts'

const ownerUrl = process.env.DATABASE_URL_OWNER_TEST
const appUrl = process.env.DATABASE_URL_TEST
const hasDb = Boolean(ownerUrl && appUrl)
const describeDb = hasDb ? describe : describe.skip

const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} })
const appDb = postgres(appUrl, { max: 1, onnotice: () => {} })

const origin = 'http://localhost:5173'
const secret = 'test-f87-session-secret-largo-123456'
const email = 'test-f87-admin@example.com'
const token = 'token-f87-moderation-session-0123456789abcdef'
const cookie = `mapa_admin_session=${token}`
const reportHash = 'test-f87-reporter-hash'

const api = createApp({
  appOrigin: origin,
  db: appDb,
  sessionSecret: secret,
  secureCookie: false,
})

type AdminReport = {
  id: string
  lat: number
  lng: number
  crime_type: string
  status: string
  flags: number
  admin_note: string | null
}

type ReportListResponse = {
  items: AdminReport[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

let adminId: string | undefined
const reportIds: string[] = []

async function clean() {
  if (reportIds.length > 0) {
    await owner`delete from reports where id = any(${reportIds}::uuid[])`
    reportIds.length = 0
  }
  if (adminId) {
    await owner`delete from admin_audit_log where actor = ${adminId}::uuid`
    await owner`delete from admin_sessions where admin_id = ${adminId}::uuid`
    await owner`delete from admin_users where id = ${adminId}::uuid`
    adminId = undefined
  }
  await owner`delete from admin_audit_log where actor in (select id from admin_users where email = ${email})`
  await owner`delete from admin_sessions where admin_id in (select id from admin_users where email = ${email})`
  await owner`delete from admin_users where email = ${email}`
}

async function listReports(query = '?status=pending&pageSize=100'): Promise<ReportListResponse> {
  const res = await api.request(`/api/admin/reports${query}`, { headers: { cookie } })
  expect(res.status).toBe(200)
  return (await res.json()) as ReportListResponse
}

async function listPending(): Promise<ReportListResponse> {
  return listReports()
}

async function insertReport(input: {
  crimeType: string
  source: 'citizen' | 'press'
  status: 'visible' | 'pending'
  flags: number
  adminNote?: string | null
}): Promise<string> {
  const sourceUrl = input.source === 'press' ? 'https://example.com/nota-f87' : null
  const rows = await owner<{ id: string }[]>`
    insert into reports (
      geom, crime_type, stolen_item, modus, place_type, offenders, violence,
      occurred_on, time_band, denounced, source, source_url, status, flags,
      reporter_hash, admin_note
    ) values (
      ST_SetSRID(ST_MakePoint(-58.955, -27.455), 4326)::geography,
      ${input.crimeType}::crime_type, 'celular'::stolen_item, 'a_pie'::modus,
      'via_publica'::place_type, '1'::offenders_count, 'sin_violencia'::violence_level,
      today_ar(), 'noche'::time_band, 'no'::denounced_status,
      ${input.source}::report_source, ${sourceUrl}, ${input.status}::report_status,
      ${input.flags}, ${reportHash}, ${input.adminNote ?? null}
    )
    returning id
  `
  const id = rows[0]!.id
  reportIds.push(id)
  return id
}

async function updateStatuses(ids: string[], status: string) {
  return api.request('/api/admin/reports/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, cookie },
    body: JSON.stringify({ ids, status }),
  })
}

describeDb('cola de moderación admin contra DB real (F8.7)', () => {
  beforeAll(async () => {
    await clean()
    const rows = await owner<{ id: string }[]>`
      insert into admin_users (email, password_hash)
      values (${email}, 'hash-ficticio-no-usado')
      returning id
    `
    adminId = rows[0]!.id
    await owner`
      insert into admin_sessions (admin_id, token_hash, mfa_passed, expires_at)
      values (${adminId}::uuid, ${sessionTokenHash(token, secret)}, true, now() + interval '1 hour')
    `
  })

  afterAll(async () => {
    await clean()
    await owner.end({ timeout: 5 })
    await appDb.end({ timeout: 5 })
  })

  it('lista pending con ubicación y aplica aprobar/ocultar en lote auditado', async () => {
    const unauthorized = await api.request('/api/admin/reports?status=pending')
    expect(unauthorized.status).toBe(401)

    const before = await listPending()
    expect(before.items.every((item) => item.status === 'pending')).toBe(true)

    const pendingCitizen = await insertReport({
      crimeType: 'robo_persona',
      source: 'citizen',
      status: 'pending',
      flags: 3,
      adminNote: 'Nota interna F8.7',
    })
    const pendingPress = await insertReport({
      crimeType: 'comercio',
      source: 'press',
      status: 'pending',
      flags: 4,
    })
    const visible = await insertReport({
      crimeType: 'vehiculo',
      source: 'citizen',
      status: 'visible',
      flags: 0,
    })

    const afterInsert = await listPending()
    const ids = afterInsert.items.map((item) => item.id)
    expect(afterInsert.total - before.total).toBe(2)
    expect(ids).toContain(pendingCitizen)
    expect(ids).toContain(pendingPress)
    expect(ids).not.toContain(visible)

    const citizen = afterInsert.items.find((item) => item.id === pendingCitizen)
    expect(citizen).toMatchObject({
      lat: -27.455,
      lng: -58.955,
      crime_type: 'robo_persona',
      status: 'pending',
      flags: 3,
      admin_note: 'Nota interna F8.7',
    })
    expect(JSON.stringify(afterInsert)).not.toContain(reportHash)
    expect(JSON.stringify(afterInsert)).not.toContain(email)

    const invalidQuery = await api.request('/api/admin/reports?status=otro', {
      headers: { cookie },
    })
    expect(invalidQuery.status).toBe(400)

    const todayRows = await owner<{ today: string }[]>`select today_ar()::text as today`
    const today = todayRows[0]!.today
    const filtered = await listReports(
      `?status=pending&tipo=robo_persona&source=citizen&from=${today}&to=${today}` +
        `&q=${encodeURIComponent(pendingCitizen.slice(0, 8).toUpperCase())}`,
    )
    expect(filtered.total).toBe(1)
    expect(filtered.items.map((item) => item.id)).toEqual([pendingCitizen])

    const noMatch = await listReports('?q=ffffffff-ffff-4fff-8fff-ffffffffffff')
    expect(noMatch).toMatchObject({ total: 0, totalPages: 0, items: [] })

    const pageOne = await listReports('?status=pending&pageSize=1&page=1')
    const pageTwo = await listReports('?status=pending&pageSize=1&page=2')
    expect(pageOne).toMatchObject({ page: 1, pageSize: 1 })
    expect(pageOne.total).toBeGreaterThanOrEqual(2)
    expect(pageOne.totalPages).toBe(pageOne.total)
    expect(pageOne.items).toHaveLength(1)
    expect(pageTwo.items).toHaveLength(1)
    expect(pageOne.items[0]!.id).not.toBe(pageTwo.items[0]!.id)
    expect([pendingCitizen, pendingPress]).toContain(pageOne.items[0]!.id)
    expect([pendingCitizen, pendingPress]).toContain(pageTwo.items[0]!.id)

    const invalidDate = await api.request('/api/admin/reports?from=2026-02-31', {
      headers: { cookie },
    })
    expect(invalidDate.status).toBe(400)

    const invalidStatus = await updateStatuses([pendingCitizen], 'pending')
    expect(invalidStatus.status).toBe(400)

    const approve = await updateStatuses([pendingCitizen, pendingPress], 'visible')
    expect(approve.status).toBe(200)
    expect(await approve.json()).toEqual({
      updated: 2,
      ids: [pendingCitizen, pendingPress],
    })

    const hide = await updateStatuses([pendingPress], 'hidden')
    expect(hide.status).toBe(200)

    const deleteOne = await updateStatuses([visible], 'deleted')
    expect(deleteOne.status).toBe(200)

    const rows = await owner<{ id: string; status: string; updated_by: string | null }[]>`
      select id, status::text as status, updated_by
      from reports
      where id = any(${reportIds}::uuid[])
    `
    const byId = new Map(rows.map((row) => [row.id, row]))
    expect(byId.get(pendingCitizen)).toMatchObject({ status: 'visible', updated_by: adminId })
    expect(byId.get(pendingPress)).toMatchObject({ status: 'hidden', updated_by: adminId })
    expect(byId.get(visible)).toMatchObject({ status: 'deleted', updated_by: adminId })

    const auditRows = await owner<
      { action: string; record_id: string; old_data: unknown; new_data: unknown }[]
    >`
      select action, record_id, old_data, new_data
      from admin_audit_log
      where actor = ${adminId}::uuid and action = 'status' and table_name = 'reports'
      order by id
    `
    const parseJson = (value: unknown) =>
      typeof value === 'string' ? JSON.parse(value) : value
    const auditForCitizen = auditRows.filter((row) => row.record_id === pendingCitizen)
    expect(auditForCitizen).toHaveLength(1)
    expect(auditForCitizen[0]!.action).toBe('status')
    expect(parseJson(auditForCitizen[0]!.old_data)).toEqual({ status: 'pending' })
    expect(parseJson(auditForCitizen[0]!.new_data)).toEqual({ status: 'visible' })
    expect(auditRows.filter((row) => row.record_id === pendingPress)).toHaveLength(2)
    expect(auditRows.filter((row) => row.record_id === visible)).toHaveLength(1)

    const afterModeration = await listPending()
    const remainingIds = afterModeration.items.map((item) => item.id)
    expect(remainingIds).not.toContain(pendingCitizen)
    expect(remainingIds).not.toContain(pendingPress)

    const notFound = await updateStatuses(['77777777-7777-4777-8777-777777777777'], 'hidden')
    expect(notFound.status).toBe(404)
  })
})
