import 'dotenv/config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { createApp } from '../apps/api/src/app.ts'
import { dailyIpHash, todayAr } from '../apps/api/src/lib/hash.ts'

const ownerUrl = process.env.DATABASE_URL_OWNER_TEST
const appUrl = process.env.DATABASE_URL_TEST
const hasDb = Boolean(ownerUrl && appUrl)

const describeDb = hasDb ? describe : describe.skip

const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} })
const appDb = postgres(appUrl, { max: 1, onnotice: () => {} })

const origin = 'http://localhost:5173'
const pepper = 'test-f73-pepper-largo-123456'
// Direcciones de documentación RFC 5737; nunca IPs reales.
const clientIp = '203.0.113.70'
const otherIp = '203.0.113.71'
const rateIp = '203.0.113.72'
const exposureIp = '203.0.113.73'
const hashes = {
  client: dailyIpHash(pepper, clientIp, todayAr()),
  other: dailyIpHash(pepper, otherIp, todayAr()),
  rate: dailyIpHash(pepper, rateIp, todayAr()),
  exposure: dailyIpHash(pepper, exposureIp, todayAr()),
}
const testHashes = Object.values(hashes)
const validBody = {
  reason: 'datos_incorrectos',
  contact_email: 'vecino@example.com',
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
}

type SettingsRow = {
  max_votes_per_day: number
}

let originalSettings: SettingsRow

const api = createApp({
  appOrigin: origin,
  db: appDb,
  hashPepper: pepper,
  verifyTurnstile: async () => true,
})

function postTakedown(body: unknown = validBody, ip = clientIp) {
  return api.request('/api/takedowns', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  })
}

async function createTestReport(): Promise<string> {
  const rows = await owner<{ id: string }[]>`
    insert into reports (
      geom, crime_type, stolen_item, modus, place_type, offenders, violence,
      occurred_on, time_band, denounced
    ) values (
      ST_SetSRID(ST_MakePoint(-58.984, -27.4605), 4326)::geography,
      'robo_persona', 'celular', 'a_pie', 'via_publica', '2', 'sin_violencia',
      today_ar(), 'noche', 'no'
    )
    returning id
  `
  return rows[0]!.id
}

describeDb('POST /api/takedowns contra DB real (F7.3)', () => {
  const createdIds: string[] = []

  beforeAll(async () => {
    const rows = await owner<SettingsRow[]>`
      select max_votes_per_day from app_settings where id = true
    `
    originalSettings = rows[0]!
    await owner`delete from takedown_requests where requester_hash = any(${testHashes})`
  })

  afterAll(async () => {
    if (originalSettings) {
      await owner`
        update app_settings set max_votes_per_day = ${originalSettings.max_votes_per_day}
        where id = true
      `
    }
    await owner`delete from takedown_requests where requester_hash = any(${testHashes})`
    if (createdIds.length > 0) {
      await owner`delete from reports where id = any(${createdIds}::uuid[])`
    }
    await owner.end({ timeout: 5 })
    await appDb.end({ timeout: 5 })
  })

  async function restoreSettings() {
    await owner`
      update app_settings set max_votes_per_day = ${originalSettings.max_votes_per_day}
      where id = true
    `
  }

  it('guarda la solicitud vinculada al reporte, con email y solo el hash diario', async () => {
    const id = await createTestReport()
    createdIds.push(id)

    const res = await postTakedown({ ...validBody, report_id: id })
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })

    const rows = await owner<{
      report_id: string | null
      reason: string
      contact_email: string | null
      requester_hash: string
    }[]>`
      select report_id, reason, contact_email, requester_hash
      from takedown_requests where requester_hash = ${hashes.client}
    `
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({
      report_id: id,
      reason: 'datos_incorrectos',
      contact_email: 'vecino@example.com',
      requester_hash: hashes.client,
    })
    expect(rows[0]!.requester_hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('permite una solicitud general sin reporte ni email', async () => {
    const res = await postTakedown(
      { reason: 'otro', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' },
      otherIp,
    )
    expect(res.status).toBe(201)

    const rows = await owner<{
      report_id: string | null
      reason: string
      contact_email: string | null
    }[]>`
      select report_id, reason, contact_email
      from takedown_requests where requester_hash = ${hashes.other}
    `
    expect(rows).toEqual([{ report_id: null, reason: 'otro', contact_email: null }])
  })

  it('aplica el límite diario por huella con 429 y no inserta una fila extra', async () => {
    await owner`update app_settings set max_votes_per_day = 1 where id = true`
    try {
      const body = { reason: 'otro', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }
      const first = await postTakedown(body, rateIp)
      expect(first.status).toBe(201)

      const second = await postTakedown(body, rateIp)
      expect(second.status).toBe(429)
      expect(await second.json()).toEqual({ error: 'rate_limited' })

      const rows = await owner<{ count: number }[]>`
        select count(*)::int as count from takedown_requests where requester_hash = ${hashes.rate}
      `
      expect(rows[0]?.count).toBe(1)
    } finally {
      await restoreSettings()
    }
  })

  it('no expone el email de contacto en rutas públicas ni en las vistas públicas', async () => {
    const email = 'privado-baja-f74@example.com'
    const id = await createTestReport()
    createdIds.push(id)

    const created = await postTakedown(
      { ...validBody, report_id: id, contact_email: email },
      exposureIp,
    )
    expect(created.status).toBe(201)
    expect(JSON.stringify(await created.json())).not.toContain(email)

    for (const url of ['/api/health', '/api/settings', '/api/reports?dias=30']) {
      const res = await api.request(url)
      expect(res.status).toBe(200)
      expect(JSON.stringify(await res.json())).not.toContain(email)
    }

    const vote = await api.request(`/api/reports/${id}/vote`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin,
        'x-forwarded-for': exposureIp,
      },
      body: JSON.stringify({ kind: 'confirm', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }),
    })
    expect(vote.status).toBe(201)
    expect(JSON.stringify(await vote.json())).not.toContain(email)

    const columns = await owner<{ column_name: string }[]>`
      select column_name from information_schema.columns
      where table_name in ('public_reports', 'public_settings')
    `
    expect(columns.map((c) => c.column_name)).not.toContain('contact_email')
    expect(columns.every((c) => !c.column_name.includes('email'))).toBe(true)

    const stored = await owner<{ contact_email: string }[]>`
      select contact_email from takedown_requests where requester_hash = ${hashes.exposure}
    `
    expect(stored[0]?.contact_email).toBe(email)
  })
})
