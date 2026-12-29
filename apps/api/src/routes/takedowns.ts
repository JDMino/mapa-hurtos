import type { Hono } from 'hono'
import { takedownSchema } from '@mapa/shared'
import { getDb } from '../lib/db.ts'
import { getEnv } from '../lib/env.ts'
import { dailyIpHash, todayAr } from '../lib/hash.ts'
import { createTurnstileVerifier } from '../lib/turnstile.ts'
import { clientIp, type PublicRouteDeps } from './public.ts'

type TakedownSettingsRow = {
  max_votes_per_day: number
}

export function registerTakedownRoutes(app: Hono, deps: PublicRouteDeps = {}) {
  const db = () => deps.db ?? getDb()
  const verifyTurnstile = deps.verifyTurnstile ?? createTurnstileVerifier(deps.turnstileSecret)

  app.post('/api/takedowns', async (c) => {
    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }

    const parsed = takedownSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)
    const body = parsed.data

    const settingsRows = await db()<TakedownSettingsRow[]>`
      select max_votes_per_day from app_settings limit 1
    `
    const settings = settingsRows[0]
    if (!settings) return c.json({ error: 'internal_error' }, 500)

    const ip = clientIp(c)
    if (!(await verifyTurnstile(body.turnstileToken, ip))) {
      return c.json({ error: 'captcha_failed' }, 403)
    }

    const hash = dailyIpHash(deps.hashPepper ?? getEnv().HASH_PEPPER, ip, todayAr())
    const countRows = await db()<{ count: number }[]>`
      select count(*)::int as count from takedown_requests
      where requester_hash = ${hash}
        and (created_at at time zone 'America/Argentina/Buenos_Aires')::date = today_ar()
    `
    if ((countRows[0]?.count ?? 0) >= settings.max_votes_per_day) {
      return c.json({ error: 'rate_limited' }, 429)
    }

    if (body.report_id) {
      const reportRows = await db()<{ id: string }[]>`
        select id from reports where id = ${body.report_id}::uuid and status = 'visible' limit 1
      `
      if (!reportRows[0]) return c.json({ error: 'report_not_found' }, 404)
    }

    await db()`
      insert into takedown_requests (report_id, reason, contact_email, requester_hash)
      values (
        ${body.report_id ?? null}::uuid,
        ${body.reason}::takedown_reason,
        ${body.contact_email ?? null},
        ${hash}
      )
    `

    return c.json({ ok: true }, 201)
  })
}
