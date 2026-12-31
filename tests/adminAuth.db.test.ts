import 'dotenv/config'
import { hashSync } from 'bcryptjs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { createApp } from '../apps/api/src/app.ts'
import { dailyIpHash, todayAr } from '../apps/api/src/lib/hash.ts'
import { requireAdmin, sessionTokenHash } from '../apps/api/src/lib/session.ts'

const ownerUrl = process.env.DATABASE_URL_OWNER_TEST
const appUrl = process.env.DATABASE_URL_TEST
const hasDb = Boolean(ownerUrl && appUrl)
const describeDb = hasDb ? describe : describe.skip

const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} })
const appDb = postgres(appUrl, { max: 1, onnotice: () => {} })

const origin = 'http://localhost:5173'
const pepper = 'test-f81-pepper-largo-123456'
const secret = 'test-f81-session-secret-largo-123456'
const email = 'test-f81-admin@example.com'
const password = 'ClaveSegura123!'
const passwordHash = hashSync(password, 4)
// Direcciones RFC 5737 de documentación; nunca IPs reales.
const ips = [
  '203.0.113.100',
  '203.0.113.101',
  '203.0.113.102',
  '203.0.113.103',
  '203.0.113.104',
  '203.0.113.105',
  '203.0.113.106',
  '203.0.113.107',
  '203.0.113.108',
  '203.0.113.109',
  '203.0.113.110',
]
const fingerprints = ips.map((ip) => dailyIpHash(pepper, ip, todayAr()))

let adminId: string

const api = createApp({
  appOrigin: origin,
  db: appDb,
  hashPepper: pepper,
  sessionSecret: secret,
  secureCookie: false,
})
api.get('/api/admin/_probe', requireAdmin({ db: appDb, sessionSecret: secret }), (c) =>
  c.json({ ok: true, email: c.var.adminSession.email }),
)

function postLogin(body: unknown, ip = ips[0]) {
  return api.request('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

function cookiePair(response: Response): string {
  return (response.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
}

async function clean() {
  if (adminId) {
    await owner`delete from admin_audit_log where actor = ${adminId}::uuid`
    await owner`delete from admin_sessions where admin_id = ${adminId}::uuid`
    await owner`delete from admin_users where id = ${adminId}::uuid`
  }
  await owner`delete from auth_attempts where hash = any(${fingerprints})`
}

describeDb('login, sesiones y requireAdmin contra DB real (F8.1)', () => {
  beforeAll(async () => {
    await clean()
    const rows = await owner<{ id: string }[]>`
      insert into admin_users (email, password_hash)
      values (${email}, ${passwordHash})
      returning id
    `
    adminId = rows[0]!.id
  })

  afterAll(async () => {
    await clean()
    await owner.end({ timeout: 5 })
    await appDb.end({ timeout: 5 })
  })

  it('crea sesión parcial hasheada con cookie httpOnly y auditoría en la misma transacción', async () => {
    const res = await postLogin({ email, password })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ mfa_required: true, mfa_enabled: false })
    const cookie = res.headers.get('set-cookie') ?? ''
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    const token = cookiePair(res).split('=')[1] ?? ''
    expect(token.length).toBeGreaterThanOrEqual(32)

    const sessions = await owner<{ token_hash: string; mfa_passed: boolean }[]>`
      select token_hash, mfa_passed from admin_sessions where admin_id = ${adminId}::uuid
    `
    expect(sessions).toEqual([{ token_hash: sessionTokenHash(token, secret), mfa_passed: false }])
    expect(sessions[0]!.token_hash).not.toBe(token)

    const logs = await owner<{ action: string; table_name: string; record_id: string }[]>`
      select action, table_name, record_id from admin_audit_log
      where actor = ${adminId}::uuid order by id
    `
    expect(logs).toEqual([
      { action: 'login', table_name: 'admin_sessions', record_id: expect.any(String) },
    ])
  })

  it('me devuelve datos seguros, requireAdmin exige MFA y logout borra la sesión', async () => {
    await owner`delete from admin_sessions where admin_id = ${adminId}::uuid`
    const login = await postLogin({ email, password }, ips[1])
    const cookie = cookiePair(login)
    const tokenHash = sessionTokenHash(cookie.split('=')[1] ?? '', secret)

    const me = await api.request('/api/admin/me', { headers: { cookie } })
    expect(me.status).toBe(200)
    expect(await me.json()).toEqual({
      id: adminId,
      email,
      mfa_enabled: false,
      mfa_passed: false,
    })

    const partial = await api.request('/api/admin/_probe', { headers: { cookie } })
    expect(partial.status).toBe(403)
    expect(await partial.json()).toEqual({ error: 'mfa_required' })

    await owner`update admin_sessions set mfa_passed = true where admin_id = ${adminId}::uuid`
    const full = await api.request('/api/admin/_probe', { headers: { cookie } })
    expect(full.status).toBe(200)
    expect(await full.json()).toEqual({ ok: true, email })

    const logout = await api.request('/api/admin/logout', {
      method: 'POST',
      headers: { origin, cookie },
    })
    expect(logout.status).toBe(200)
    expect(logout.headers.get('set-cookie')).toContain('Max-Age=0')
    expect((await api.request('/api/admin/_probe', { headers: { cookie } })).status).toBe(401)
    const sessions = await owner<{ token_hash: string }[]>`
      select token_hash from admin_sessions where admin_id = ${adminId}::uuid
    `
    expect(sessions.map((s) => s.token_hash)).not.toContain(tokenHash)
  })

  it('bloquea la cuenta tras 5 fallos con mensaje genérico y sin sesión', async () => {
    const failures = []
    for (let i = 0; i < 5; i += 1) {
      const res = await postLogin({ email, password: 'incorrecta' }, ips[2 + i])
      expect(res.status).toBe(401)
      expect(await res.json()).toEqual({ error: 'invalid_credentials' })
      failures.push(res)
    }
    expect(failures[4]!.headers.get('set-cookie')).toBeNull()

    const locked = await owner<{ failed_attempts: number; locked_until: Date | null }[]>`
      select failed_attempts, locked_until from admin_users where id = ${adminId}::uuid
    `
    expect(locked[0]!.failed_attempts).toBe(5)
    expect(new Date(locked[0]!.locked_until!).getTime()).toBeGreaterThan(Date.now())

    const correctWhileLocked = await postLogin({ email, password }, ips[7])
    expect(correctWhileLocked.status).toBe(401)

    await owner`update admin_users set failed_attempts = 0, locked_until = null where id = ${adminId}::uuid`
  })

  it('limita los intentos por huella a 10 en 15 minutos', async () => {
    for (let i = 0; i < 10; i += 1) {
      const res = await postLogin({ email: 'no-existe@example.com', password: 'x' }, ips[8])
      expect(res.status).toBe(401)
    }
    const limited = await postLogin({ email, password }, ips[8])
    expect(limited.status).toBe(429)
    expect(await limited.json()).toEqual({ error: 'too_many_attempts' })
    const rows = await owner<{ count: number }[]>`
      select count(*)::int as count from auth_attempts where hash = ${fingerprints[8]}
    `
    expect(rows[0]!.count).toBe(10)
  })
})
