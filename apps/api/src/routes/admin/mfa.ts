import { createHmac } from 'node:crypto'
import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { insertAudit } from '../../lib/audit.ts'
import { getDb, type SqlClient } from '../../lib/db.ts'
import { getEnv } from '../../lib/env.ts'
import { dailyIpHash, todayAr } from '../../lib/hash.ts'
import { loadAdminSession, type SessionDeps } from '../../lib/session.ts'
import { createTotpEnrollment, isValidTotpCode, openTotpSecret } from '../../lib/totp.ts'
import { clientIp } from '../public.ts'

export type AdminMfaDeps = SessionDeps & {
  hashPepper?: string
  totpEncKey?: string
}

const MAX_CODE_ATTEMPTS = 10
const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) })

type UserTotpRow = {
  totp_secret_enc: string | null
  totp_enabled: boolean
}

type RateLimit = { hash: string; limited: boolean }

function mfaFingerprint(c: Context, pepper: string): string {
  const daily = dailyIpHash(pepper, clientIp(c), todayAr())
  return createHmac('sha256', pepper).update(`mfa|${daily}`).digest('hex')
}

async function checkCodeRateLimit(db: SqlClient, hash: string): Promise<RateLimit> {
  const rows = await db<{ count: number }[]>`
    select count(*)::int as count from auth_attempts
    where hash = ${hash} and at > now() - interval '15 minutes'
  `
  return { hash, limited: (rows[0]?.count ?? 0) >= MAX_CODE_ATTEMPTS }
}

export function registerAdminMfaRoutes(app: Hono, deps: AdminMfaDeps = {}) {
  const db = () => deps.db ?? getDb()
  const pepper = () => deps.hashPepper ?? getEnv().HASH_PEPPER

  app.post('/api/admin/mfa/enroll', async (c) => {
    const session = await loadAdminSession(c, deps)
    if (!session) return c.json({ error: 'unauthorized' }, 401)

    const dbClient = db()
    const rows = await dbClient<UserTotpRow[]>`
      select totp_secret_enc, totp_enabled from admin_users where id = ${session.admin_id}::uuid limit 1
    `
    if (rows[0]?.totp_enabled) return c.json({ error: 'mfa_already_enabled' }, 409)

    const enrollment = await createTotpEnrollment(session.email, deps.totpEncKey)
    await dbClient.begin(async (tx) => {
      await tx`
        update admin_users
        set totp_secret_enc = ${enrollment.secretEnc}, totp_enabled = false
        where id = ${session.admin_id}::uuid
      `
      await insertAudit(tx, {
        actor: session.admin_id,
        action: 'mfa_enroll',
        tableName: 'admin_users',
        recordId: session.admin_id,
      })
    })
    return c.json({
      secret: enrollment.secret,
      otpauthUrl: enrollment.otpauthUrl,
      qrDataUrl: enrollment.qrDataUrl,
    })
  })

  app.post('/api/admin/mfa/confirm', async (c) => {
    const session = await loadAdminSession(c, deps)
    if (!session) return c.json({ error: 'unauthorized' }, 401)

    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }
    const parsed = codeSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)

    const dbClient = db()
    const limit = await checkCodeRateLimit(dbClient, mfaFingerprint(c, pepper()))
    if (limit.limited) return c.json({ error: 'too_many_attempts' }, 429)

    const rows = await dbClient<UserTotpRow[]>`
      select totp_secret_enc, totp_enabled from admin_users where id = ${session.admin_id}::uuid limit 1
    `
    const user = rows[0]
    if (user?.totp_enabled) return c.json({ error: 'mfa_already_enabled' }, 409)
    if (!user?.totp_secret_enc) return c.json({ error: 'mfa_not_enrolled' }, 403)
    const secret = openTotpSecret(user.totp_secret_enc, deps.totpEncKey)
    if (!secret) return c.json({ error: 'mfa_unavailable' }, 500)

    if (!(await isValidTotpCode(secret, parsed.data.code))) {
      await dbClient`insert into auth_attempts (hash) values (${limit.hash})`
      return c.json({ error: 'invalid_totp' }, 403)
    }

    await dbClient.begin(async (tx) => {
      await tx`update admin_users set totp_enabled = true where id = ${session.admin_id}::uuid`
      await tx`update admin_sessions set mfa_passed = true where id = ${session.id}::uuid`
      await insertAudit(tx, {
        actor: session.admin_id,
        action: 'mfa_confirm',
        tableName: 'admin_users',
        recordId: session.admin_id,
      })
    })
    return c.json({ ok: true, mfa_passed: true })
  })

  app.post('/api/admin/mfa/verify', async (c) => {
    const session = await loadAdminSession(c, deps)
    if (!session) return c.json({ error: 'unauthorized' }, 401)
    if (session.mfa_passed) return c.json({ ok: true })

    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }
    const parsed = codeSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)

    const dbClient = db()
    const limit = await checkCodeRateLimit(dbClient, mfaFingerprint(c, pepper()))
    if (limit.limited) return c.json({ error: 'too_many_attempts' }, 429)

    const rows = await dbClient<UserTotpRow[]>`
      select totp_secret_enc, totp_enabled from admin_users where id = ${session.admin_id}::uuid limit 1
    `
    const user = rows[0]
    if (!user?.totp_enabled || !user.totp_secret_enc) {
      return c.json({ error: 'mfa_not_enrolled' }, 403)
    }
    const secret = openTotpSecret(user.totp_secret_enc, deps.totpEncKey)
    if (!secret) return c.json({ error: 'mfa_unavailable' }, 500)

    if (!(await isValidTotpCode(secret, parsed.data.code))) {
      await dbClient`insert into auth_attempts (hash) values (${limit.hash})`
      return c.json({ error: 'invalid_totp' }, 403)
    }

    await dbClient.begin(async (tx) => {
      await tx`update admin_sessions set mfa_passed = true where id = ${session.id}::uuid`
      await insertAudit(tx, {
        actor: session.admin_id,
        action: 'mfa_verify',
        tableName: 'admin_sessions',
        recordId: session.id,
      })
    })
    return c.json({ ok: true })
  })
}
