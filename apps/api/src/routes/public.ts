import type { Context, Hono } from 'hono'
import { z } from 'zod'
import {
  createReportSchema,
  crimeTypeSchema,
  isWithinGeofence,
  reportFiltersSchema,
  snapPoint,
  timeBandSchema,
  violenceLevelSchema,
  type OccurredWhen,
  type ReportFilters,
} from '@mapa/shared'
import { getDb, type SqlClient } from '../lib/db.ts'
import { getEnv } from '../lib/env.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'
import { createTurnstileVerifier, type TurnstileVerifier } from '../lib/turnstile.ts'

export type PublicRouteDeps = {
  db?: SqlClient
  hashPepper?: string
  turnstileSecret?: string
  verifyTurnstile?: TurnstileVerifier
}

const OCCURRED_WHEN_DAYS: Record<OccurredWhen, number> = {
  hoy: 0,
  ayer: 1,
  hace_3_dias: 3,
  hace_una_semana: 7,
  hace_un_mes: 30,
}

// La geocerca se valida después de Turnstile y del límite diario (docs/02 §7).
const createReportBodySchema = createReportSchema.extend({
  lat: z.number().finite(),
  lng: z.number().finite(),
})

type SettingsRow = {
  reporting_enabled: boolean
  max_reports_per_day: number
  max_days_back: number
}

function dateMinusDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

export function clientIp(c: Context): string | undefined {
  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)
    ?.incoming
  return incoming?.socket?.remoteAddress
}

const publicSettingsSchema = z.object({
  reporting_enabled: z.boolean(),
  voting_enabled: z.boolean(),
  banner_text: z.string().nullable(),
})

const publicReportSchema = z.object({
  id: z.string().uuid(),
  lat: z.number(),
  lng: z.number(),
  crime_type: z.string(),
  stolen_item: z.string(),
  modus: z.string(),
  place_type: z.string(),
  offenders: z.string(),
  violence: z.string(),
  occurred_on: z.string(),
  time_band: z.string(),
  denounced: z.string(),
  source: z.string(),
  source_url: z.string().nullable(),
  confirmations: z.number().int(),
  weight: z.number(),
})

export type PublicSettings = z.infer<typeof publicSettingsSchema>
export type PublicReport = z.infer<typeof publicReportSchema>

function parseCsvEnum<T extends string>(
  value: string | undefined,
  itemSchema: z.ZodType<T>,
): T[] | undefined {
  if (value === undefined) return undefined
  const parts = value
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
  if (parts.length === 0) return []
  const parsed = z.array(itemSchema).safeParse(parts)
  if (!parsed.success) return undefined
  return parsed.data
}

function parseFilters(query: Record<string, string | undefined>): ReportFilters | null {
  const tipos = parseCsvEnum(query.tipos, crimeTypeSchema)
  if (query.tipos !== undefined && tipos === undefined) return null

  const raw: Record<string, unknown> = {}
  if (query.dias !== undefined) raw.dias = query.dias
  if (tipos !== undefined) raw.tipos = tipos
  if (query.franja !== undefined) {
    const band = timeBandSchema.safeParse(query.franja)
    if (!band.success) return null
    raw.franja = band.data
  }
  if (query.violencia !== undefined) {
    const violence = violenceLevelSchema.safeParse(query.violencia)
    if (!violence.success) return null
    raw.violencia = violence.data
  }

  const parsed = reportFiltersSchema.safeParse(raw)
  if (!parsed.success) return null
  return parsed.data
}

function normalizeReportRow(row: Record<string, unknown>): PublicReport {
  const occurred = row.occurred_on
  const occurred_on =
    occurred instanceof Date
      ? occurred.toISOString().slice(0, 10)
      : String(occurred).slice(0, 10)

  return publicReportSchema.parse({
    ...row,
    occurred_on,
    lat: Number(row.lat),
    lng: Number(row.lng),
    confirmations: Number(row.confirmations),
    weight: Number(row.weight),
  })
}

export function registerPublicRoutes(app: Hono, deps: PublicRouteDeps = {}) {
  const db = () => deps.db ?? getDb()
  const verifyTurnstile = deps.verifyTurnstile ?? createTurnstileVerifier(deps.turnstileSecret)

  app.get('/api/settings', async (c) => {
    const rows = await db()<PublicSettings[]>`select * from public_settings limit 1`
    const row = rows[0]
    if (!row) return c.json({ error: 'not_found' }, 404)
    return c.json(publicSettingsSchema.parse(row))
  })

  app.get('/api/reports', async (c) => {
    const filters = parseFilters({
      dias: c.req.query('dias'),
      tipos: c.req.query('tipos'),
      franja: c.req.query('franja'),
      violencia: c.req.query('violencia'),
    })
    if (!filters) {
      return c.json({ error: 'invalid_filters' }, 400)
    }

    const tiposParam = filters.tipos.length > 0 ? filters.tipos : null
    const franjaParam = filters.franja ?? null
    const violenciaParam = filters.violencia ?? null

    const rows = await db()<Record<string, unknown>[]>`
      select * from reports_in_range(
        ${filters.dias}::int,
        ${tiposParam}::crime_type[],
        ${franjaParam}::time_band,
        ${violenciaParam}::violence_level
      )
    `

    const items = rows.map(normalizeReportRow)
    return c.json({ items, count: items.length })
  })

  app.post('/api/reports', async (c) => {
    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }

    const parsed = createReportBodySchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)
    const body = parsed.data

    const settingsRows = await db()<SettingsRow[]>`
      select reporting_enabled, max_reports_per_day, max_days_back from app_settings limit 1
    `
    const settings = settingsRows[0]
    if (!settings || !settings.reporting_enabled) {
      return c.json({ error: 'reporting_paused' }, 503)
    }

    const ip = clientIp(c)
    if (!(await verifyTurnstile(body.turnstileToken, ip))) {
      return c.json({ error: 'captcha_failed' }, 403)
    }

    const today = todayAr()
    const hash = dailyIpHash(deps.hashPepper ?? getEnv().HASH_PEPPER, ip, today)
    const countRows = await db()<{ count: number }[]>`
      select count(*)::int as count from reports
      where reporter_hash = ${hash}
        and (created_at at time zone 'America/Argentina/Buenos_Aires')::date = today_ar()
    `
    if ((countRows[0]?.count ?? 0) >= settings.max_reports_per_day) {
      return c.json({ error: 'rate_limited' }, 429)
    }

    if (!isWithinGeofence({ lat: body.lat, lng: body.lng })) {
      return c.json({ error: 'outside_geofence' }, 422)
    }

    const offset = OCCURRED_WHEN_DAYS[body.occurred_when]
    if (offset > settings.max_days_back) {
      return c.json({ error: 'invalid_date' }, 422)
    }
    const occurredOn = dateMinusDays(today, offset)

    const point = snapPoint({ lat: body.lat, lng: body.lng })
    const inserted = await db()<{ id: string }[]>`
      insert into reports (
        geom, crime_type, stolen_item, modus, place_type, offenders, violence,
        occurred_on, time_band, denounced, reporter_hash
      ) values (
        ST_SetSRID(ST_MakePoint(${point.lng}, ${point.lat}), 4326)::geography,
        ${body.crime_type}::crime_type, ${body.stolen_item}::stolen_item,
        ${body.modus}::modus, ${body.place_type}::place_type,
        ${body.offenders}::offenders_count, ${body.violence}::violence_level,
        ${occurredOn}::date, ${body.time_band}::time_band,
        ${body.denounced}::denounced_status, ${hash}
      )
      returning id
    `
    const id = inserted[0]?.id
    if (!id) return c.json({ error: 'internal_error' }, 500)
    return c.json({ id }, 201)
  })
}
