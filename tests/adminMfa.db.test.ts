import 'dotenv/config'
import { createHmac } from 'node:crypto'
import { hashSync } from 'bcryptjs'
import { generate } from 'otplib'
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
const pepper = 'test-f82-pepper-largo-123456'
const secret = 'test-f82-session-secret-largo-123456'
const encKey = 'test-f82-totp-enc-key-largo-123456'
const email = 'test-f82-admin@example.com'
const password = 'ClaveSegura123!'
const passwordHash = hashSync(password, 4)
// Dirección RFC 5737 de documentación; nunca una IP real.
const clientIp = '203.0.113.120'
const dailyHash = dailyIpHash(pepper, clientIp, todayAr())
const mfaHash = createHmac('sha256', pepper).update(`mfa|${dailyHash}`).digest('hex')
const attemptHashes = [dailyHash, mfaHash]

let adminId: string

const api = createApp({
  appOrigin: origin,
  db: appDb,
  hashPepper: pepper,
  sessionSecret: secret,
  totpEncKey: encKey,
  secureCookie: false,
})
api.get('/api/admin/_probe', requireAdmin({ db: appDb, sessionSecret: secret }), (c) =>
  c.json({ ok: true, email: c.var.adminSession.email }),
)

function post(path: string, body?: unknown, cookie?: string) {
  const headers: Record<string, string> = { origin, 'x-forwarded-for': clientIp }
  if (cookie) headers.cookie = cookie
  if (body !== undefined) headers['content-type'] = 'application/json'
  return api.request(path, {
    method: 'POST',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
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
  await owner`delete from auth_attempts where hash = any(${attemptHashes})`
}

describeDb('MFA TOTP contra DB real (F8.2)', () => {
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

  it('enroll cifra el secreto, confirm activa MFA y habilita requireAdmin', async () => {
    const login = await post('/api/admin/login', { email, password })
    expect(login.status).toBe(200)
    expect(await login.json()).toEqual({ mfa_required: true, mfa_enabled: false })
    const cookie = cookiePair(login)

    expect((await api.request('/api/admin/_probe', { headers: { cookie } })).status).toBe(403)
    const earlyVerify = await post('/api/admin/mfa/verify', { code: '123456' }, cookie)
    expect(earlyVerify.status).toBe(403)
    expect(await earlyVerify.json()).toEqual({ error: 'mfa_not_enrolled' })

    const enroll = await post('/api/admin/mfa/enroll', undefined, cookie)
    expect(enroll.status).toBe(200)
    const enrolled = (await enroll.json()) as {
      secret: string
      otpauthUrl: string
      qrDataUrl: string
    }
    expect(enrolled.qrDataUrl).toContain('data:image/png;base64,')
    expect(enrolled.otpauthUrl).toContain(encodeURIComponent('Mapa de Hurtos'))

    const userRows = await owner<{ totp_secret_enc: string | null; totp_enabled: boolean }[]>`
      select totp_secret_enc, totp_enabled from admin_users where id = ${adminId}::uuid
    `
    expect(userRows[0]!.totp_enabled).toBe(false)
    expect(userRows[0]!.totp_secret_enc).toBeTruthy()
    expect(userRows[0]!.totp_secret_enc).not.toContain(enrolled.secret)

    const badConfirm = await post('/api/admin/mfa/confirm', { code: '000000' }, cookie)
    expect(badConfirm.status).toBe(403)
    expect(await badConfirm.json()).toEqual({ error: 'invalid_totp' })

    const code = await generate({ secret: enrolled.secret })
    const confirm = await post('/api/admin/mfa/confirm', { code }, cookie)
    expect(confirm.status).toBe(200)
    expect(await confirm.json()).toEqual({ ok: true, mfa_passed: true })

    const sessionRows = await owner<{ mfa_passed: boolean; token_hash: string }[]>`
      select mfa_passed, token_hash from admin_sessions where admin_id = ${adminId}::uuid
    `
    expect(sessionRows[0]!.mfa_passed).toBe(true)
    expect(sessionRows[0]!.token_hash).toBe(
      sessionTokenHash(cookie.split('=')[1] ?? '', secret),
    )

    const probe = await api.request('/api/admin/_probe', { headers: { cookie } })
    expect(probe.status).toBe(200)
    expect(await probe.json()).toEqual({ ok: true, email })

    const logs = await owner<{ action: string }[]>`
      select action from admin_audit_log where actor = ${adminId}::uuid order by id
    `
    expect(logs.map((l) => l.action)).toEqual(['login', 'mfa_enroll', 'mfa_confirm'])
    expect((await post('/api/admin/mfa/enroll', undefined, cookie)).status).toBe(409)
  })

  it('verify en un nuevo login completa la sesión con el código TOTP', async () => {
    const userRows = await owner<{ totp_secret_enc: string }[]>`
      select totp_secret_enc from admin_users where id = ${adminId}::uuid
    `
    // Recuperamos el secreto cifrado y lo desciframos para generar el código válido.
    const { openTotpSecret } = await import('../apps/api/src/lib/totp.ts')
    const totpSecret = openTotpSecret(userRows[0]!.totp_secret_enc, encKey)!
    expect(totpSecret).toBeTruthy()

    const login = await post('/api/admin/login', { email, password })
    expect(login.status).toBe(200)
    expect(await login.json()).toEqual({ mfa_required: true, mfa_enabled: true })
    const cookie = cookiePair(login)

    expect((await api.request('/api/admin/_probe', { headers: { cookie } })).status).toBe(403)
    expect((await post('/api/admin/mfa/verify', { code: '000000' }, cookie)).status).toBe(403)

    const code = await generate({ secret: totpSecret })
    const verify = await post('/api/admin/mfa/verify', { code }, cookie)
    expect(verify.status).toBe(200)
    expect(await verify.json()).toEqual({ ok: true })

    const probe = await api.request('/api/admin/_probe', { headers: { cookie } })
    expect(probe.status).toBe(200)
    const me = await api.request('/api/admin/me', { headers: { cookie } })
    expect(await me.json()).toEqual({
      id: adminId,
      email,
      mfa_enabled: true,
      mfa_passed: true,
    })
    const logs = await owner<{ action: string }[]>`
      select action from admin_audit_log where actor = ${adminId}::uuid order by id
    `
    expect(logs.at(-1)?.action).toBe('mfa_verify')
  })
})
