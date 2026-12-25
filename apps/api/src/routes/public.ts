import type { Hono } from 'hono'
import { z } from 'zod'
import {
  crimeTypeSchema,
  reportFiltersSchema,
  timeBandSchema,
  violenceLevelSchema,
  type ReportFilters,
} from '@mapa/shared'
import { getDb, type SqlClient } from '../lib/db.ts'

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

export function registerPublicRoutes(app: Hono, injectedDb?: SqlClient) {
  const db = () => injectedDb ?? getDb()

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
}
