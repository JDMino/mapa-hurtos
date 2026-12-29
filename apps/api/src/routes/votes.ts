import type { Hono } from 'hono'
import { z } from 'zod'
import { voteSchema } from '@mapa/shared'
import { getDb } from '../lib/db.ts'
import { getEnv } from '../lib/env.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'
import { createTurnstileVerifier } from '../lib/turnstile.ts'
import { clientIp, type PublicRouteDeps } from './public.ts'

const idSchema = z.string().uuid()

type VoteSettingsRow = {
  voting_enabled: boolean
  max_votes_per_day: number
}

export function registerVoteRoutes(app: Hono, deps: PublicRouteDeps = {}) {
  const db = () => deps.db ?? getDb()
  const verifyTurnstile = deps.verifyTurnstile ?? createTurnstileVerifier(deps.turnstileSecret)

  app.post('/api/reports/:id/vote', async (c) => {
    const idParsed = idSchema.safeParse(c.req.param('id'))
    if (!idParsed.success) return c.json({ error: 'invalid_body' }, 400)

    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }

    const parsed = voteSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)
    const body = parsed.data

    const settingsRows = await db()<VoteSettingsRow[]>`
      select voting_enabled, max_votes_per_day from app_settings limit 1
    `
    const settings = settingsRows[0]
    if (!settings || !settings.voting_enabled) {
      return c.json({ error: 'voting_paused' }, 503)
    }

    const ip = clientIp(c)
    if (!(await verifyTurnstile(body.turnstileToken, ip))) {
      return c.json({ error: 'captcha_failed' }, 403)
    }

    const hash = dailyIpHash(deps.hashPepper ?? getEnv().HASH_PEPPER, ip, todayAr())
    const countRows = await db()<{ count: number }[]>`
      select count(*)::int as count from report_votes
      where voter_hash = ${hash}
        and (created_at at time zone 'America/Argentina/Buenos_Aires')::date = today_ar()
    `
    if ((countRows[0]?.count ?? 0) >= settings.max_votes_per_day) {
      return c.json({ error: 'rate_limited' }, 429)
    }

    const reportRows = await db()<{ id: string }[]>`
      select id from reports where id = ${idParsed.data}::uuid and status = 'visible' limit 1
    `
    if (!reportRows[0]) return c.json({ error: 'report_not_found' }, 404)

    const inserted = await db()<{ report_id: string }[]>`
      insert into report_votes (report_id, kind, voter_hash)
      values (${idParsed.data}::uuid, ${body.kind}::vote_kind, ${hash})
      on conflict (report_id, voter_hash) do nothing
      returning report_id
    `
    if (!inserted[0]) return c.json({ error: 'already_voted' }, 409)

    return c.json({ ok: true }, 201)
  })
}
