import type { Hono } from 'hono'
import { CRIME_TYPES, REPORT_SOURCES, type CrimeType, type ReportSource } from '@mapa/shared'
import { getDb } from '../../lib/db.ts'
import { requireAdmin, type SessionDeps } from '../../lib/session.ts'

export type AdminStatsDeps = SessionDeps

type SummaryRow = {
  total_reports: number
  reports_last_24h: number
  pending_reports: number
  flagged_reports: number
}

type TakedownCountRow = {
  open_takedowns: number
}

type TypeRow = {
  crime_type: CrimeType
  count: number
}

type SourceRow = {
  source: ReportSource
  count: number
}

export type AdminStats = {
  total_reports: number
  reports_last_24h: number
  pending_reports: number
  flagged_reports: number
  open_takedowns: number
  by_type: Array<{ crime_type: CrimeType; count: number }>
  by_source: Array<{ source: ReportSource; count: number }>
}

const EMPTY_SUMMARY: SummaryRow = {
  total_reports: 0,
  reports_last_24h: 0,
  pending_reports: 0,
  flagged_reports: 0,
}

export function registerAdminStatsRoutes(app: Hono, deps: AdminStatsDeps = {}) {
  const db = () => deps.db ?? getDb()

  app.get('/api/admin/stats', requireAdmin(deps), async (c) => {
    const summaryRows = await db()<SummaryRow[]>`
      select
        count(*) filter (where status <> 'deleted')::int as total_reports,
        count(*) filter (
          where status <> 'deleted' and created_at > now() - interval '24 hours'
        )::int as reports_last_24h,
        count(*) filter (where status = 'pending')::int as pending_reports,
        count(*) filter (where status <> 'deleted' and flags > 0)::int as flagged_reports
      from reports
    `
    const summary = summaryRows[0] ?? EMPTY_SUMMARY

    const takedownRows = await db()<TakedownCountRow[]>`
      select count(*)::int as open_takedowns
      from takedown_requests
      where status = 'open'
    `

    const typeRows = await db()<TypeRow[]>`
      select crime_type::text as crime_type, count(*)::int as count
      from reports
      where status <> 'deleted'
      group by crime_type
    `

    const sourceRows = await db()<SourceRow[]>`
      select source::text as source, count(*)::int as count
      from reports
      where status <> 'deleted'
      group by source
    `

    const typeCounts = new Map(typeRows.map((row) => [row.crime_type, Number(row.count)]))
    const sourceCounts = new Map(sourceRows.map((row) => [row.source, Number(row.count)]))

    const stats: AdminStats = {
      total_reports: Number(summary.total_reports),
      reports_last_24h: Number(summary.reports_last_24h),
      pending_reports: Number(summary.pending_reports),
      flagged_reports: Number(summary.flagged_reports),
      open_takedowns: Number(takedownRows[0]?.open_takedowns ?? 0),
      by_type: CRIME_TYPES.map((crime_type) => ({
        crime_type,
        count: typeCounts.get(crime_type) ?? 0,
      })),
      by_source: REPORT_SOURCES.map((source) => ({
        source,
        count: sourceCounts.get(source) ?? 0,
      })),
    }

    return c.json(stats)
  })
}
