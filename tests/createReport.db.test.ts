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
const pepper = 'test-f66-pepper-largo-123456'
// Dirección de documentación RFC 5737; nunca una IP real.
const clientIp = '203.0.113.66'
const testHash = dailyIpHash(pepper, clientIp, todayAr())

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

let originalSettings: SettingsRow

const api = createApp({
  appOrigin: origin,
  db: appDb,
  hashPepper: pepper,
  verifyTurnstile: async () => true,
})

function postReport(body: unknown = validBody) {
  return api.request('/api/reports', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      'x-forwarded-for': clientIp,
    },
    body: JSON.stringify(body),
  })
}

async function countTestReports(): Promise<number> {
  const rows = await owner<{ count: number }[]>`
    select count(*)::int as count from reports where reporter_hash = ${testHash}
  `
  return rows[0]?.count ?? 0
}

async function restoreSettings() {
  await owner`
    update app_settings
    set reporting_enabled = ${originalSettings.reporting_enabled},
        max_reports_per_day = ${originalSettings.max_reports_per_day},
        max_days_back = ${originalSettings.max_days_back}
    where id = true
  `
}

describeDb('POST /api/reports contra DB real (F6.6)', () => {
  beforeAll(async () => {
    const rows = await owner<SettingsRow[]>`
      select reporting_enabled, max_reports_per_day, max_days_back from app_settings where id = true
    `
    originalSettings = rows[0]!
    await owner`delete from report_votes where report_id in (select id from reports where reporter_hash = ${testHash})`
    await owner`delete from reports where reporter_hash = ${testHash}`
  })

  afterAll(async () => {
    if (originalSettings) await restoreSettings()
    await owner`delete from report_votes where report_id in (select id from reports where reporter_hash = ${testHash})`
    await owner`delete from reports where reporter_hash = ${testHash}`
    await owner.end({ timeout: 5 })
    await appDb.end({ timeout: 5 })
  })

  it('rechaza enums inválidos con 400 sin insertar', async () => {
    const res = await postReport({ ...validBody, crime_type: 'delito_inexistente' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_body' })
    expect(await countTestReports()).toBe(0)
  })

  it('rechaza coordenadas fuera de la geocerca con 422 sin insertar', async () => {
    const res = await postReport({ ...validBody, lat: -27.9 })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'outside_geofence' })
    expect(await countTestReports()).toBe(0)
  })

  it('devuelve 503 cuando los reportes están pausados', async () => {
    await owner`update app_settings set reporting_enabled = false where id = true`
    try {
      const res = await postReport()
      expect(res.status).toBe(503)
      expect(await res.json()).toEqual({ error: 'reporting_paused' })
      expect(await countTestReports()).toBe(0)
    } finally {
      await restoreSettings()
    }
  })

  it('aplica el límite diario con 429 en el segundo envío', async () => {
    await owner`update app_settings set max_reports_per_day = 1 where id = true`
    try {
      const first = await postReport()
      expect(first.status).toBe(201)
      expect(await countTestReports()).toBe(1)

      const second = await postReport()
      expect(second.status).toBe(429)
      expect(await second.json()).toEqual({ error: 'rate_limited' })
      expect(await countTestReports()).toBe(1)
    } finally {
      await restoreSettings()
    }
  })

  it('guarda la ubicación ajustada a la grilla de 0,0005° y solo el hash del IP', async () => {
    const res = await postReport({ ...validBody, lat: -27.46013, lng: -58.98437 })
    expect(res.status).toBe(201)
    const { id } = (await res.json()) as { id: string }

    const rows = await owner<{
      lng: number
      lat: number
      reporter_hash: string
      source: string
      occurred_on: string
    }[]>`
      select ST_X(geom::geometry) as lng, ST_Y(geom::geometry) as lat,
             reporter_hash, source, occurred_on::text as occurred_on
      from reports where id = ${id}::uuid
    `
    const row = rows[0]
    expect(row).toBeDefined()
    expect(row!.lat).toBe(-27.46)
    expect(row!.lng).toBe(-58.9845)
    expect(row!.reporter_hash).toBe(testHash)
    expect(row!.reporter_hash).toMatch(/^[0-9a-f]{64}$/)
    expect(row!.source).toBe('citizen')
    expect(row!.occurred_on).toBeDefined()

    const columns = await owner<{ column_name: string }[]>`
      select column_name from information_schema.columns
      where table_name = 'reports'
    `
    expect(columns.map((c) => c.column_name)).not.toContain('ip')
  })
})
