import { generate } from 'otplib'
import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { sessionTokenHash } from '../lib/session.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const secret = 'secreto-de-sesion-de-prueba-largo-12345'
const encKey = 'clave-de-cifrado-totp-de-prueba-largo'
const adminId = '11111111-1111-4111-8111-111111111111'
const email = 'admin@ejemplo.com'
const clientIp = '203.0.113.91'

type SessionRow = {
  id: string
  admin_id: string
  email: string
  totp_enabled: boolean
  mfa_passed: boolean
  token_hash: string
  expires_at: Date
  last_seen: Date
}

type FakeDbState = {
  user: { totp_secret_enc: string | null; totp_enabled: boolean }
  sessions: SessionRow[]
  authAttempts: string[]
  auditRows: unknown[][]
  queries: string[]
  codeAttempts?: number
}

function makeFakeDb(state: FakeDbState) {
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ')
    state.queries.push(query)
    if (query.includes('from auth_attempts') && query.includes('count(*)')) {
      return Promise.resolve([{ count: state.codeAttempts ?? 0 }])
    }
    if (query.includes('insert into auth_attempts')) {
      state.authAttempts.push(String(values[0]))
      return Promise.resolve([])
    }
    if (query.includes('select s.id, s.admin_id')) {
      return Promise.resolve(
        state.sessions.filter((s) => s.token_hash === values[0] && s.expires_at > new Date()),
      )
    }
    if (query.includes('update admin_sessions')) {
      const target = state.sessions.find((s) => s.id === String(values[0]))
      if (target && query.includes('mfa_passed = true')) target.mfa_passed = true
      return Promise.resolve([])
    }
    if (query.includes('select totp_secret_enc, totp_enabled')) {
      return Promise.resolve([state.user])
    }
    if (query.includes('update admin_users') && query.includes('totp_secret_enc')) {
      state.user.totp_secret_enc = String(values[0])
      state.user.totp_enabled = false
      return Promise.resolve([])
    }
    if (query.includes('update admin_users') && query.includes('totp_enabled = true')) {
      state.user.totp_enabled = true
      return Promise.resolve([])
    }
    if (query.includes('insert into admin_audit_log')) {
      state.auditRows.push(values)
      return Promise.resolve([])
    }
    return Promise.resolve([])
  }) as unknown

  const db = fn as never
  return Object.assign(db, { begin: (cb: (tx: unknown) => unknown) => cb(db) })
}

function makeState(): FakeDbState {
  return {
    user: { totp_secret_enc: null, totp_enabled: false },
    sessions: [],
    authAttempts: [],
    auditRows: [],
    queries: [],
  }
}

function makeApp(state: FakeDbState, totpEncKey = encKey) {
  return createApp({
    appOrigin: origin,
    db: makeFakeDb(state),
    hashPepper: pepper,
    sessionSecret: secret,
    totpEncKey,
    secureCookie: false,
  })
}

function addSession(state: FakeDbState, mfaPassed = false): string {
  const token = `token-de-prueba-de-sesion-largo-${state.sessions.length.toString().padStart(10, '0')}`
  state.sessions.push({
    id: `33333333-3333-4333-8333-${String(state.sessions.length).padStart(12, '0')}`,
    admin_id: adminId,
    email,
    totp_enabled: state.user.totp_enabled,
    mfa_passed: mfaPassed,
    token_hash: sessionTokenHash(token, secret),
    expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000),
    last_seen: new Date(),
  })
  return `mapa_admin_session=${token}`
}

function postMfa(
  app: ReturnType<typeof createApp>,
  path: 'enroll' | 'confirm' | 'verify',
  body?: unknown,
  cookie?: string,
) {
  const headers: Record<string, string> = { origin, 'x-forwarded-for': clientIp }
  if (cookie) headers.cookie = cookie
  if (body !== undefined) headers['content-type'] = 'application/json'
  return app.request(`/api/admin/mfa/${path}`, {
    method: 'POST',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

describe('MFA TOTP de admin (F8.2)', () => {
  it('exige sesión para enroll, confirm y verify', async () => {
    const app = makeApp(makeState())
    for (const path of ['enroll', 'confirm', 'verify'] as const) {
      const res = await postMfa(app, path, path === 'enroll' ? undefined : { code: '123456' })
      expect(res.status).toBe(401)
      expect(await res.json()).toEqual({ error: 'unauthorized' })
    }
  })

  it('enroll genera secreto, QR y URI sin activar MFA ni guardar el secreto en claro', async () => {
    const state = makeState()
    const app = makeApp(state)
    const cookie = addSession(state)
    const res = await postMfa(app, 'enroll', undefined, cookie)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      secret: string
      otpauthUrl: string
      qrDataUrl: string
    }
    expect(body.secret).toMatch(/^[A-Z2-7]+$/)
    expect(body.otpauthUrl).toContain('otpauth://totp/')
    expect(body.qrDataUrl).toContain('data:image/png;base64,')
    expect(state.user.totp_enabled).toBe(false)
    expect(state.user.totp_secret_enc).toBeTruthy()
    expect(state.user.totp_secret_enc).not.toContain(body.secret)
    expect(state.auditRows.at(-1)?.[1]).toBe('mfa_enroll')
  })

  it('confirm valida el código, activa MFA y completa la sesión', async () => {
    const state = makeState()
    const app = makeApp(state)
    const cookie = addSession(state)
    const enrolled = (await (await postMfa(app, 'enroll', undefined, cookie)).json()) as {
      secret: string
    }

    expect((await postMfa(app, 'confirm', { code: 'abc' }, cookie)).status).toBe(400)
    const bad = await postMfa(app, 'confirm', { code: '000000' }, cookie)
    expect(bad.status).toBe(403)
    expect(await bad.json()).toEqual({ error: 'invalid_totp' })
    expect(state.authAttempts).toHaveLength(1)

    const code = await generate({ secret: enrolled.secret })
    const ok = await postMfa(app, 'confirm', { code }, cookie)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ ok: true, mfa_passed: true })
    expect(state.user.totp_enabled).toBe(true)
    expect(state.sessions[0]!.mfa_passed).toBe(true)
    expect(state.auditRows.at(-1)?.[1]).toBe('mfa_confirm')
    expect((await postMfa(app, 'confirm', { code }, cookie)).status).toBe(409)
  })

  it('verify exige MFA activado y solo completa la sesión con un código válido', async () => {
    const state = makeState()
    const app = makeApp(state)
    const cookie = addSession(state)

    const notEnrolled = await postMfa(app, 'verify', { code: '123456' }, cookie)
    expect(notEnrolled.status).toBe(403)
    expect(await notEnrolled.json()).toEqual({ error: 'mfa_not_enrolled' })

    const enrolled = (await (await postMfa(app, 'enroll', undefined, cookie)).json()) as {
      secret: string
    }
    const pending = await postMfa(app, 'verify', { code: '123456' }, cookie)
    expect(pending.status).toBe(403)
    expect(await pending.json()).toEqual({ error: 'mfa_not_enrolled' })

    const code = await generate({ secret: enrolled.secret })
    const confirm = await postMfa(app, 'confirm', { code }, cookie)
    expect(confirm.status).toBe(200)

    // Sesión nueva tras otro login: parcial hasta verify.
    const loginCookie = addSession(state)
    const bad = await postMfa(app, 'verify', { code: '000000' }, loginCookie)
    expect(bad.status).toBe(403)
    expect(await bad.json()).toEqual({ error: 'invalid_totp' })

    const ok = await postMfa(app, 'verify', { code }, loginCookie)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ ok: true })
    expect(state.sessions[1]!.mfa_passed).toBe(true)
    expect(state.auditRows.at(-1)?.[1]).toBe('mfa_verify')
    expect((await postMfa(app, 'verify', { code }, loginCookie)).status).toBe(200)
  })

  it('distingue el secreto indescifrable (clave actual distinta) de MFA no enrolado', async () => {
    const state = makeState()
    const app = makeApp(state)
    const cookie = addSession(state)
    const enrolled = (await (await postMfa(app, 'enroll', undefined, cookie)).json()) as {
      secret: string
    }
    const code = await generate({ secret: enrolled.secret })
    const confirm = await postMfa(app, 'confirm', { code }, cookie)
    expect(confirm.status).toBe(200)

    const partialCookie = addSession(state)
    const otherKeyApp = makeApp(state, 'otra-clave-de-cifrado-distinta-a-la-anterior')
    const res = await postMfa(otherKeyApp, 'verify', { code }, partialCookie)
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'mfa_unavailable' })
    expect(state.sessions[1]!.mfa_passed).toBe(false)
  })

  it('limita los intentos de código por huella', async () => {
    const state = makeState()
    state.codeAttempts = 10
    const app = makeApp(state)
    const cookie = addSession(state)
    const res = await postMfa(app, 'verify', { code: '123456' }, cookie)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'too_many_attempts' })
  })
})
