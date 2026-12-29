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
const pepper = 'test-f77-pepper-largo-123456'
// Dirección de documentación RFC 5737; nunca una IP real.
const clientIp = '203.0.113.77'
const testHash = dailyIpHash(pepper, clientIp, todayAr())
const validBody = { kind: 'confirm', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }

type SettingsRow = {
  voting_enabled: boolean
  max_votes_per_day: number
}

let originalSettings: SettingsRow
const createdIds: string[] = []

const api = createApp({
  appOrigin: origin,
  db: appDb,
  hashPepper: pepper,
  verifyTurnstile: async () => true,
})

function postVote(body: unknown = validBody, id?: string, ip = clientIp) {
  const target = id ?? createdIds[createdIds.length - 1]
  return api.request(`/api/reports/${target}/vote`, {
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
  const id = rows[0]!.id
  createdIds.push(id)
  return id
}

async function restoreSettings() {
  await owner`
    update app_settings
    set voting_enabled = ${originalSettings.voting_enabled},
        max_votes_per_day = ${originalSettings.max_votes_per_day}
    where id = true
  `
}

describeDb('POST /api/reports/:id/vote contra DB real (F7.1)', () => {
  beforeAll(async () => {
    const rows = await owner<SettingsRow[]>`
      select voting_enabled, max_votes_per_day from app_settings where id = true
    `
    originalSettings = rows[0]!
  })

  afterAll(async () => {
    if (originalSettings) await restoreSettings()
    if (createdIds.length > 0) {
      await owner`delete from reports where id = any(${createdIds}::uuid[])`
    }
    await owner.end({ timeout: 5 })
    await appDb.end({ timeout: 5 })
  })

  it('registra el voto, guarda solo el hash diario y actualiza el conteo', async () => {
    const id = await createTestReport()
    const res = await postVote(validBody, id)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ ok: true })

    const votes = await owner<{ voter_hash: string; kind: string }[]>`
      select voter_hash, kind from report_votes where report_id = ${id}::uuid
    `
    expect(votes).toEqual([{ voter_hash: testHash, kind: 'confirm' }])
    expect(votes[0]!.voter_hash).toMatch(/^[0-9a-f]{64}$/)

    const reports = await owner<{ confirmations: number; flags: number }[]>`
      select confirmations, flags from reports where id = ${id}::uuid
    `
    expect(reports[0]).toEqual({ confirmations: 1, flags: 0 })
  })

  it('rechaza un segundo voto de la misma huella para el mismo reporte con 409', async () => {
    const id = createdIds[0]!
    const res = await postVote({ kind: 'flag', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX' }, id)
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'already_voted' })

    const votes = await owner<{ count: number }[]>`
      select count(*)::int as count from report_votes where report_id = ${id}::uuid
    `
    expect(votes[0]?.count).toBe(1)
  })

  it('devuelve 503 cuando los votos están pausados', async () => {
    const id = await createTestReport()
    await owner`update app_settings set voting_enabled = false where id = true`
    try {
      const res = await postVote(validBody, id)
      expect(res.status).toBe(503)
      expect(await res.json()).toEqual({ error: 'voting_paused' })
    } finally {
      await restoreSettings()
    }
  })

  it('aplica el límite diario de votos con 429 en el envío siguiente', async () => {
    // Otra IP de documentación RFC 5737 para partir de 0 votos en el día.
    const rateIp = '203.0.113.78'
    await owner`update app_settings set max_votes_per_day = 1 where id = true`
    try {
      const firstId = await createTestReport()
      const secondId = await createTestReport()
      const first = await postVote(validBody, firstId, rateIp)
      expect(first.status).toBe(201)

      const second = await postVote(validBody, secondId, rateIp)
      expect(second.status).toBe(429)
      expect(await second.json()).toEqual({ error: 'rate_limited' })
    } finally {
      await restoreSettings()
    }
  })

  it('devuelve 404 para un reporte que no está visible', async () => {
    const id = await createTestReport()
    await owner`update app_settings set max_votes_per_day = 100 where id = true`
    try {
      await owner`update reports set status = 'pending' where id = ${id}::uuid`
      const res = await postVote(validBody, id)
      expect(res.status).toBe(404)
      expect(await res.json()).toEqual({ error: 'report_not_found' })
    } finally {
      await restoreSettings()
    }
  })
})
