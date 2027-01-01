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
const secret = 'test-f86-session-secret-largo-123456'
const email = 'test-f86-admin@example.com'
const token = 'token-f86-stats-session-0123456789abcdef'
const cookie = `mapa_admin_session=${token}`
const reportHash = 'test-f86-report-hash'
const requesterHash = 'test-f86-requester'

const api = createApp({
  appOrigin: origin,
  db: appDb,
  sessionSecret: secret,
  secureCookie: false,
})

type AdminStats = {
  total_reports: number
  reports_last_24h: number
  pending_reports: number
  flagged_reports: number
  open_takedowns: number
  by_type: Array<{ crime_type: string; count: number }>
  by_source: Array<{ source: string; count: number }>
}

let adminId: string | undefined
const reportIds: string[] = []
const takedownIds: string[] = []

async function clean() {
  if (takedownIds.length > 0) {
    await owner`delete from takedown_requests where id = any(${takedownIds}::uuid[])`
    takedownIds.length = 0
  }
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
  await owner`delete from admin_users where email = ${email}`
}

async function getStats(): Promise<AdminStats> {
  const res = await api.request('/api/admin/stats', { headers: { cookie } })
  expect(res.status).toBe(200)
  return (await res.json()) as AdminStats
}

function countFor(
  rows: Array<{ crime_type?: string; source?: string; count: number }>,
  key: 'crime_type' | 'source',
  value: string,
): number {
  return rows.find((row) => row[key] === value)?.count ?? 0
}

async function insertReport(input: {
  crimeType: string
  source: 'citizen' | 'press'
  status: 'visible' | 'pending' | 'hidden' | 'deleted'
  flags: number
  createdAt: Date
}): Promise<string> {
  const sourceUrl = input.source === 'press' ? 'https://example.com/nota' : null
  const rows = await owner<{ id: string }[]>`
    insert into reports (
      geom, crime_type, stolen_item, modus, place_type, offenders, violence,
      occurred_on, time_band, denounced, source, source_url, status, flags,
      reporter_hash, admin_note, created_at
    ) values (
      ST_SetSRID(ST_MakePoint(-58.98, -27.46), 4326)::geography,
      ${input.crimeType}::crime_type, 'celular'::stolen_item, 'a_pie'::modus,
      'via_publica'::place_type, '1'::offenders_count, 'sin_violencia'::violence_level,
      today_ar(), 'noche'::time_band, 'no'::denounced_status,
      ${input.source}::report_source, ${sourceUrl}, ${input.status}::report_status,
      ${input.flags}, ${reportHash}, 'TEST F8.6', ${input.createdAt}
    )
    returning id
  `
  const id = rows[0]!.id
  reportIds.push(id)
  return id
}

describeDb('GET /api/admin/stats contra DB real (F8.6)', () => {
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

  it('calcula totales, últimas 24 h, pendientes, marcados, bajas abiertas y desglose', async () => {
    const unauthorized = await api.request('/api/admin/stats')
    expect(unauthorized.status).toBe(401)

    const before = await getStats()
    expect(before.by_type).toHaveLength(6)
    expect(before.by_source).toHaveLength(2)

    const recent = new Date(Date.now() - 60 * 60 * 1000)
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)

    const visible = await insertReport({
      crimeType: 'robo_persona',
      source: 'citizen',
      status: 'visible',
      flags: 0,
      createdAt: recent,
    })
    await insertReport({
      crimeType: 'comercio',
      source: 'press',
      status: 'visible',
      flags: 2,
      createdAt: recent,
    })
    await insertReport({
      crimeType: 'vehiculo',
      source: 'citizen',
      status: 'pending',
      flags: 3,
      createdAt: twoDaysAgo,
    })
    await insertReport({
      crimeType: 'domicilio',
      source: 'citizen',
      status: 'hidden',
      flags: 1,
      createdAt: twoDaysAgo,
    })
    await insertReport({
      crimeType: 'robo_persona',
      source: 'citizen',
      status: 'deleted',
      flags: 9,
      createdAt: recent,
    })

    const takedowns = await owner<{ id: string }[]>`
      insert into takedown_requests (report_id, reason, requester_hash, status)
      values
        (${visible}::uuid, 'otro'::takedown_reason, ${requesterHash}, 'open'::takedown_status),
        (${visible}::uuid, 'otro'::takedown_reason, ${requesterHash}, 'accepted'::takedown_status)
      returning id
    `
    takedownIds.push(...takedowns.map((row) => row.id))

    const after = await getStats()
    expect(after.total_reports - before.total_reports).toBe(4)
    expect(after.reports_last_24h - before.reports_last_24h).toBe(2)
    expect(after.pending_reports - before.pending_reports).toBe(1)
    expect(after.flagged_reports - before.flagged_reports).toBe(3)
    expect(after.open_takedowns - before.open_takedowns).toBe(1)

    expect(countFor(after.by_type, 'crime_type', 'robo_persona')).toBe(
      countFor(before.by_type, 'crime_type', 'robo_persona') + 1,
    )
    expect(countFor(after.by_type, 'crime_type', 'comercio')).toBe(
      countFor(before.by_type, 'crime_type', 'comercio') + 1,
    )
    expect(countFor(after.by_type, 'crime_type', 'vehiculo')).toBe(
      countFor(before.by_type, 'crime_type', 'vehiculo') + 1,
    )
    expect(countFor(after.by_type, 'crime_type', 'domicilio')).toBe(
      countFor(before.by_type, 'crime_type', 'domicilio') + 1,
    )
    expect(countFor(after.by_type, 'crime_type', 'arrebato_motochorro')).toBe(
      countFor(before.by_type, 'crime_type', 'arrebato_motochorro'),
    )
    expect(countFor(after.by_source, 'source', 'citizen')).toBe(
      countFor(before.by_source, 'source', 'citizen') + 3,
    )
    expect(countFor(after.by_source, 'source', 'press')).toBe(
      countFor(before.by_source, 'source', 'press') + 1,
    )

    const raw = JSON.stringify(after)
    expect(raw).not.toContain(reportHash)
    expect(raw).not.toContain(requesterHash)
    expect(raw).not.toContain(email)
  })
})
