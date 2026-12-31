import { createHmac, randomBytes } from 'node:crypto'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import type { Context } from 'hono'
import { getDb, type SqlClient } from './db.ts'
import { getEnv } from './env.ts'

export const SESSION_COOKIE = 'mapa_admin_session'
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000
const ACTIVITY_REFRESH_MS = 60 * 1000

export type SessionDeps = {
  db?: SqlClient
  sessionSecret?: string
  secureCookie?: boolean
}

export type AdminSession = {
  id: string
  admin_id: string
  email: string
  mfa_enabled: boolean
  mfa_passed: boolean
  expires_at: Date
}

declare module 'hono' {
  interface ContextVariableMap {
    adminSession: AdminSession
  }
}

/** HMAC-SHA256 con SESSION_SECRET: la base nunca guarda el token en claro. */
export function sessionTokenHash(token: string, sessionSecret?: string): string {
  return createHmac('sha256', sessionSecret ?? getEnv().SESSION_SECRET).update(token).digest('hex')
}

export function newSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function sessionCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: 'Strict' as const,
    secure,
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  }
}

export function setSessionCookie(c: Context, token: string, secure: boolean): void {
  setCookie(c, SESSION_COOKIE, token, sessionCookieOptions(secure))
}

export function clearSessionCookie(c: Context, secure: boolean): void {
  deleteCookie(c, SESSION_COOKIE, sessionCookieOptions(secure))
}

export function readSessionToken(c: Context): string | undefined {
  return getCookie(c, SESSION_COOKIE)
}

type SessionRow = {
  id: string
  admin_id: string
  email: string
  totp_enabled: boolean
  mfa_passed: boolean
  expires_at: Date
  last_seen: Date
}

export async function loadAdminSession(
  c: Context,
  deps: SessionDeps = {},
): Promise<AdminSession | null> {
  const token = readSessionToken(c)
  if (!token || token.length < 32) return null

  const tokenHash = sessionTokenHash(token, deps.sessionSecret)
  const db = deps.db ?? getDb()
  const rows = await db<SessionRow[]>`
    select s.id, s.admin_id, s.mfa_passed, s.expires_at, s.last_seen,
           u.email, u.totp_enabled
    from admin_sessions s
    join admin_users u on u.id = s.admin_id
    where s.token_hash = ${tokenHash}
      and s.expires_at > now()
    limit 1
  `
  const row = rows[0]
  if (!row) return null

  const now = Date.now()
  const expiresAt = new Date(row.expires_at)
  const lastSeen = new Date(row.last_seen).getTime()
  const remaining = expiresAt.getTime() - now
  const shouldRenew = remaining < SESSION_TTL_MS / 2
  const shouldTouch = shouldRenew || now - lastSeen > ACTIVITY_REFRESH_MS

  if (shouldTouch) {
    const newExpiry = shouldRenew
      ? new Date(now + SESSION_TTL_MS).toISOString()
      : expiresAt.toISOString()
    await db`
      update admin_sessions
      set last_seen = now(), expires_at = ${newExpiry}::timestamptz
      where id = ${row.id}::uuid
    `
  }

  return {
    id: row.id,
    admin_id: row.admin_id,
    email: row.email,
    mfa_enabled: row.totp_enabled,
    mfa_passed: row.mfa_passed,
    expires_at: expiresAt,
  }
}

/** Exige sesión vigente y MFA cumplido para cualquier acción de administración. */
export function requireAdmin(deps: SessionDeps = {}) {
  return createMiddleware(async (c, next) => {
    const session = await loadAdminSession(c, deps)
    if (!session) return c.json({ error: 'unauthorized' }, 401)
    if (!session.mfa_passed) return c.json({ error: 'mfa_required' }, 403)
    c.set('adminSession', session)
    await next()
  })
}
