import type { Hono } from 'hono'
import { z } from 'zod'
import {
  CRIME_TYPES,
  DENOUNCED_STATUSES,
  MODUS,
  OFFENDERS_COUNTS,
  PLACE_TYPES,
  REPORT_SOURCES,
  REPORT_STATUSES,
  STOLEN_ITEMS,
  TIME_BANDS,
  VIOLENCE_LEVELS,
  isWithinGeofence,
  snapPoint,
  type CrimeType,
  type DenouncedStatus,
  type Modus,
  type OffendersCount,
  type PlaceType,
  type ReportSource,
  type ReportStatus,
  type StolenItem,
  type TimeBand,
  type ViolenceLevel,
} from '@mapa/shared'
import { insertAudit } from '../../lib/audit.ts'
import { getDb } from '../../lib/db.ts'
import { todayAr } from '../../lib/hash.ts'
import { requireAdmin, type SessionDeps } from '../../lib/session.ts'

export type AdminReportsDeps = SessionDeps

export type AdminReport = {
  id: string
  lat: number
  lng: number
  crime_type: CrimeType
  stolen_item: StolenItem
  modus: Modus
  place_type: PlaceType
  offenders: OffendersCount
  violence: ViolenceLevel
  occurred_on: string
  time_band: TimeBand
  denounced: DenouncedStatus
  source: ReportSource
  source_url: string | null
  status: ReportStatus
  confirmations: number
  flags: number
  admin_note: string | null
  created_at: string
}

type ReportRow = {
  id: string
  lat: number
  lng: number
  crime_type: CrimeType
  stolen_item: StolenItem
  modus: Modus
  place_type: PlaceType
  offenders: OffendersCount
  violence: ViolenceLevel
  occurred_on: Date | string
  time_band: TimeBand
  denounced: DenouncedStatus
  source: ReportSource
  source_url: string | null
  status: ReportStatus
  confirmations: number
  flags: number
  admin_note: string | null
  created_at: Date | string
}

const MODERATION_STATUSES = ['visible', 'hidden', 'deleted'] as const

const statusUpdateSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
  status: z.enum(MODERATION_STATUSES),
})

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const isoDateSchema = z.string().refine(isValidIsoDate)
const paginationNumber = (max: number) =>
  z.coerce.number().int().min(1).max(max)

const listQuerySchema = z.object({
  status: z.enum(REPORT_STATUSES).optional(),
  tipo: z.enum(CRIME_TYPES).optional(),
  source: z.enum(REPORT_SOURCES).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  q: z.string().trim().min(1).max(36).optional(),
  page: paginationNumber(100_000).default(1),
  pageSize: paginationNumber(100).default(20),
})

const idSchema = z.string().uuid()

const adminNoteSchema = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null))

const updateReportSchema = z.object({
  crime_type: z.enum(CRIME_TYPES),
  stolen_item: z.enum(STOLEN_ITEMS),
  modus: z.enum(MODUS),
  place_type: z.enum(PLACE_TYPES),
  offenders: z.enum(OFFENDERS_COUNTS),
  violence: z.enum(VIOLENCE_LEVELS),
  occurred_on: isoDateSchema,
  time_band: z.enum(TIME_BANDS),
  denounced: z.enum(DENOUNCED_STATUSES),
  status: z.enum(REPORT_STATUSES),
  admin_note: adminNoteSchema,
  lat: z.number().finite(),
  lng: z.number().finite(),
})

function toIsoDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10)
}

function toIsoDateTime(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function normalizeReport(row: ReportRow): AdminReport {
  return {
    id: row.id,
    lat: Number(row.lat),
    lng: Number(row.lng),
    crime_type: row.crime_type,
    stolen_item: row.stolen_item,
    modus: row.modus,
    place_type: row.place_type,
    offenders: row.offenders,
    violence: row.violence,
    occurred_on: toIsoDate(row.occurred_on),
    time_band: row.time_band,
    denounced: row.denounced,
    source: row.source,
    source_url: row.source_url,
    status: row.status,
    confirmations: Number(row.confirmations),
    flags: Number(row.flags),
    admin_note: row.admin_note,
    created_at: toIsoDateTime(row.created_at),
  }
}

function editableSnapshot(report: AdminReport) {
  return {
    lat: report.lat,
    lng: report.lng,
    crime_type: report.crime_type,
    stolen_item: report.stolen_item,
    modus: report.modus,
    place_type: report.place_type,
    offenders: report.offenders,
    violence: report.violence,
    occurred_on: report.occurred_on,
    time_band: report.time_band,
    denounced: report.denounced,
    status: report.status,
    admin_note: report.admin_note,
  }
}

export function registerAdminReportsRoutes(app: Hono, deps: AdminReportsDeps = {}) {
  const db = () => deps.db ?? getDb()

  app.get('/api/admin/reports', requireAdmin(deps), async (c) => {
    const rawQuery = c.req.query()
    const parsed = listQuerySchema.safeParse({
      status: rawQuery.status || undefined,
      tipo: rawQuery.tipo || undefined,
      source: rawQuery.source || undefined,
      from: rawQuery.from || undefined,
      to: rawQuery.to || undefined,
      q: rawQuery.q?.trim() || undefined,
      page: rawQuery.page,
      pageSize: rawQuery.pageSize,
    })
    if (!parsed.success) return c.json({ error: 'invalid_query' }, 400)

    const { page, pageSize } = parsed.data
    const status = parsed.data.status ?? null
    const crimeType = parsed.data.tipo ?? null
    const source = parsed.data.source ?? null
    const from = parsed.data.from ?? null
    const to = parsed.data.to ?? null
    const search = parsed.data.q?.toLowerCase() ?? null

    const countRows = await db()<{ total: number }[]>`
      select count(*)::int as total
      from reports
      where (${status}::report_status is null or status = ${status}::report_status)
        and (${crimeType}::crime_type is null or crime_type = ${crimeType}::crime_type)
        and (${source}::report_source is null or source = ${source}::report_source)
        and (${from}::date is null or occurred_on >= ${from}::date)
        and (${to}::date is null or occurred_on <= ${to}::date)
        and (${search}::text is null or position(${search} in lower(id::text)) > 0)
    `
    const total = Number(countRows[0]?.total ?? 0)
    const offset = (page - 1) * pageSize

    const rows = await db()<ReportRow[]>`
      select
        id,
        st_y(geom::geometry) as lat,
        st_x(geom::geometry) as lng,
        crime_type::text as crime_type,
        stolen_item::text as stolen_item,
        modus::text as modus,
        place_type::text as place_type,
        offenders::text as offenders,
        violence::text as violence,
        occurred_on,
        time_band::text as time_band,
        denounced::text as denounced,
        source::text as source,
        source_url,
        status::text as status,
        confirmations,
        flags,
        admin_note,
        created_at
      from reports
      where (${status}::report_status is null or status = ${status}::report_status)
        and (${crimeType}::crime_type is null or crime_type = ${crimeType}::crime_type)
        and (${source}::report_source is null or source = ${source}::report_source)
        and (${from}::date is null or occurred_on >= ${from}::date)
        and (${to}::date is null or occurred_on <= ${to}::date)
        and (${search}::text is null or position(${search} in lower(id::text)) > 0)
      order by created_at desc, id desc
      limit ${pageSize} offset ${offset}
    `

    const items = rows.map(normalizeReport)
    return c.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    })
  })

  app.get('/api/admin/reports/:id', requireAdmin(deps), async (c) => {
    const idParsed = idSchema.safeParse(c.req.param('id'))
    if (!idParsed.success) return c.json({ error: 'invalid_id' }, 400)

    const rows = await db()<ReportRow[]>`
      select
        id,
        st_y(geom::geometry) as lat,
        st_x(geom::geometry) as lng,
        crime_type::text as crime_type,
        stolen_item::text as stolen_item,
        modus::text as modus,
        place_type::text as place_type,
        offenders::text as offenders,
        violence::text as violence,
        occurred_on,
        time_band::text as time_band,
        denounced::text as denounced,
        source::text as source,
        source_url,
        status::text as status,
        confirmations,
        flags,
        admin_note,
        created_at
      from reports
      where id = ${idParsed.data}::uuid
      limit 1
    `
    const row = rows[0]
    if (!row) return c.json({ error: 'not_found' }, 404)
    return c.json(normalizeReport(row))
  })

  app.put('/api/admin/reports/:id', requireAdmin(deps), async (c) => {
    const idParsed = idSchema.safeParse(c.req.param('id'))
    if (!idParsed.success) return c.json({ error: 'invalid_id' }, 400)

    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }

    const parsed = updateReportSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)
    const body = parsed.data

    if (body.occurred_on > todayAr()) return c.json({ error: 'invalid_date' }, 422)
    if (!isWithinGeofence({ lat: body.lat, lng: body.lng })) {
      return c.json({ error: 'outside_geofence' }, 422)
    }

    const point = snapPoint({ lat: body.lat, lng: body.lng })
    const session = c.var.adminSession

    const updated = await db().begin(async (tx) => {
      const existingRows = await tx<ReportRow[]>`
        select
          id,
          st_y(geom::geometry) as lat,
          st_x(geom::geometry) as lng,
          crime_type::text as crime_type,
          stolen_item::text as stolen_item,
          modus::text as modus,
          place_type::text as place_type,
          offenders::text as offenders,
          violence::text as violence,
          occurred_on,
          time_band::text as time_band,
          denounced::text as denounced,
          source::text as source,
          source_url,
          status::text as status,
          confirmations,
          flags,
          admin_note,
          created_at
        from reports
        where id = ${idParsed.data}::uuid
        for update
      `
      const existing = existingRows[0]
      if (!existing) return null
      const previous = normalizeReport(existing)

      const rows = await tx<ReportRow[]>`
        update reports
        set geom = ST_SetSRID(ST_MakePoint(${point.lng}, ${point.lat}), 4326)::geography,
            crime_type = ${body.crime_type}::crime_type,
            stolen_item = ${body.stolen_item}::stolen_item,
            modus = ${body.modus}::modus,
            place_type = ${body.place_type}::place_type,
            offenders = ${body.offenders}::offenders_count,
            violence = ${body.violence}::violence_level,
            occurred_on = ${body.occurred_on}::date,
            time_band = ${body.time_band}::time_band,
            denounced = ${body.denounced}::denounced_status,
            status = ${body.status}::report_status,
            admin_note = ${body.admin_note},
            updated_by = ${session.admin_id}::uuid
        where id = ${idParsed.data}::uuid
        returning
          id,
          st_y(geom::geometry) as lat,
          st_x(geom::geometry) as lng,
          crime_type::text as crime_type,
          stolen_item::text as stolen_item,
          modus::text as modus,
          place_type::text as place_type,
          offenders::text as offenders,
          violence::text as violence,
          occurred_on,
          time_band::text as time_band,
          denounced::text as denounced,
          source::text as source,
          source_url,
          status::text as status,
          confirmations,
          flags,
          admin_note,
          created_at
      `
      const row = rows[0]
      if (!row) return null
      const next = normalizeReport(row)
      await insertAudit(tx, {
        actor: session.admin_id,
        action: 'update',
        tableName: 'reports',
        recordId: row.id,
        oldData: editableSnapshot(previous),
        newData: editableSnapshot(next),
      })
      return next
    })

    if (!updated) return c.json({ error: 'not_found' }, 404)
    return c.json(updated)
  })

  app.post('/api/admin/reports/status', requireAdmin(deps), async (c) => {
    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }

    const parsed = statusUpdateSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)

    const status = parsed.data.status
    const ids = [...new Set(parsed.data.ids)]
    const session = c.var.adminSession

    const updated = await db().begin(async (tx) => {
      const previous = await tx<{ id: string; status: ReportStatus }[]>`
        select id, status::text as status
        from reports
        where id = any(${ids}::uuid[])
        for update
      `
      if (previous.length === 0) return []
      const previousStatus = new Map(previous.map((row) => [row.id, row.status]))

      const rows = await tx<{ id: string }[]>`
        update reports
        set status = ${status}::report_status, updated_by = ${session.admin_id}::uuid
        where id = any(${ids}::uuid[])
        returning id
      `

      for (const row of rows) {
        await insertAudit(tx, {
          actor: session.admin_id,
          action: 'status',
          tableName: 'reports',
          recordId: row.id,
          oldData: { status: previousStatus.get(row.id) },
          newData: { status },
        })
      }

      return rows
    })

    if (updated.length === 0) return c.json({ error: 'not_found' }, 404)
    return c.json({ updated: updated.length, ids: updated.map((row) => row.id) })
  })
}
