import { compare } from 'bcryptjs'
import type { Hono } from 'hono'
import { z } from 'zod'
import { insertAudit } from '../../lib/audit.ts'
import { getDb } from '../../lib/db.ts'
import { getEnv } from '../../lib/env.ts'
import { dailyIpHash, todayAr } from '../../lib/hash.ts'
import {
  clearSessionCookie,
  loadAdminSession,
  newSessionToken,
  readSessionToken,
  sessionTokenHash,
  setSessionCookie,
  type SessionDeps,
} from '../../lib/session.ts'
import { clientIp } from '../public.ts'

export type AdminAuthDeps = SessionDeps & {
  appOrigin?: string
  hashPepper?: string
}

const MAX_ACCOUNT_FAILURES = 5
const MAX_FINGERPRINT_ATTEMPTS = 10
const LOCK_MINUTES = 15

// bcrypt ficticio para igualar el tiempo de respuesta cuando el email no existe.
const DUMMY_HASH = '$2b$10$hqqGG1p/VH4.Kiq7UgHL9e7Qzx7cd9e2yN3IQ7JucesGR1O19BxIO'

const loginSchema = z.object({
  email: z.email().max(120).transform((s) => s.trim().toLowerCase()),
  password: z.string().min(1).max(200),
})

type UserRow = {
  id: string
  email: string
  password_hash: string
  totp_enabled: boolean
  failed_attempts: number
  locked_until: Date | null
}

function isLocked(lockedUntil: Date | null): boolean {
  return lockedUntil !== null && new Date(lockedUntil).getTime() > Date.now()
}

export function registerAdminAuthRoutes(app: Hono, deps: AdminAuthDeps = {}) {
  const db = () => deps.db ?? getDb()
  const pepper = () => deps.hashPepper ?? getEnv().HASH_PEPPER
  const secureCookie =
    deps.secureCookie ??
    (process.env.NODE_ENV === 'production' || Boolean(deps.appOrigin?.startsWith('https://')))

  app.post('/api/admin/login', async (c) => {
    let raw: unknown
    try {
      raw = await c.req.json()
    } catch {
      return c.json({ error: 'invalid_json' }, 400)
    }
    const parsed = loginSchema.safeParse(raw)
    if (!parsed.success) return c.json({ error: 'invalid_body' }, 400)
    const { email, password } = parsed.data

    const fingerprint = dailyIpHash(pepper(), clientIp(c), todayAr())
    const attemptRows = await db()<{ count: number }[]>`
      select count(*)::int as count from auth_attempts
      where hash = ${fingerprint} and at > now() - interval '15 minutes'
    `
    if ((attemptRows[0]?.count ?? 0) >= MAX_FINGERPRINT_ATTEMPTS) {
      return c.json({ error: 'too_many_attempts' }, 429)
    }

    const users = await db()<UserRow[]>`
      select id, email, password_hash, totp_enabled, failed_attempts, locked_until
      from admin_users where email = ${email} limit 1
    `
    const user = users[0]
    const validPassword = await compare(password, user?.password_hash ?? DUMMY_HASH)
    const locked = user ? isLocked(user.locked_until) : false

    if (!user || !validPassword || locked) {
      await db().begin(async (tx) => {
        await tx`insert into auth_attempts (hash) values (${fingerprint})`
        if (user) {
          const nextFailures = user.failed_attempts + 1
          const shouldLock = nextFailures >= MAX_ACCOUNT_FAILURES
          await tx`
            update admin_users
            set failed_attempts = ${shouldLock ? MAX_ACCOUNT_FAILURES : nextFailures},
                locked_until = case when ${shouldLock}
                  then now() + (${LOCK_MINUTES} * interval '1 minute')
                  else null end
            where id = ${user.id}::uuid
          `
        }
      })
      // Mensaje genérico: no revela si el email existe ni si la cuenta está bloqueada.
      return c.json({ error: 'invalid_credentials' }, 401)
    }

    const token = newSessionToken()
    const tokenHash = sessionTokenHash(token, deps.sessionSecret)
    const session = await db().begin(async (tx) => {
      await tx`update admin_users set failed_attempts = 0, locked_until = null where id = ${user.id}::uuid`
      const rows = await tx<{ id: string }[]>`
        insert into admin_sessions (admin_id, token_hash, mfa_passed, expires_at)
        values (${user.id}::uuid, ${tokenHash}, false, now() + (8 * interval '1 hour'))
        returning id
      `
      await insertAudit(tx, {
        actor: user.id,
        action: 'login',
        tableName: 'admin_sessions',
        recordId: rows[0]?.id ?? null,
      })
      return rows[0]
    })

    if (!session) return c.json({ error: 'internal_error' }, 500)
    setSessionCookie(c, token, secureCookie)
    // La sesión queda parcial hasta completar MFA (F8.2).
    return c.json({ mfa_required: true, mfa_enabled: user.totp_enabled })
  })

  app.get('/api/admin/me', async (c) => {
    const session = await loadAdminSession(c, deps)
    if (!session) return c.json({ error: 'unauthorized' }, 401)
    return c.json({
      id: session.admin_id,
      email: session.email,
      mfa_enabled: session.mfa_enabled,
      mfa_passed: session.mfa_passed,
    })
  })

  app.post('/api/admin/logout', async (c) => {
    const rawToken = readSessionToken(c)
    if (rawToken) {
      const tokenHash = sessionTokenHash(rawToken, deps.sessionSecret)
      const dbClient = db()
      await dbClient.begin(async (tx) => {
        const rows = await tx<{ id: string; admin_id: string }[]>`
          select id, admin_id from admin_sessions where token_hash = ${tokenHash} limit 1
        `
        const session = rows[0]
        if (!session) return
        await tx`delete from admin_sessions where id = ${session.id}::uuid`
        await insertAudit(tx, {
          actor: session.admin_id,
          action: 'logout',
          tableName: 'admin_sessions',
          recordId: session.id,
        })
      })
    }
    clearSessionCookie(c, secureCookie)
    return c.json({ ok: true })
  })
}
