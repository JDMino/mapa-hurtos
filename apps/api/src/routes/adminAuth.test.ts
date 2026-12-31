import { hashSync } from 'bcryptjs'
import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'
import { sessionTokenHash } from '../lib/session.ts'
import { requireAdmin } from '../lib/session.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const secret = 'secreto-de-sesion-de-prueba-largo-12345'
const adminId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-3333-4333-8333-333333333333'
const email = 'admin@ejemplo.com'
const password = 'ClaveSegura123!'
const passwordHash = hashSync(password, 4)
const clientIp = '203.0.113.90'
const validBody = { email, password }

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
  attemptsCount?: number
  user?: Partial<{
    id: string
    email: string
    password_hash: string
    totp_enabled: boolean
    failed_attempts: number
    locked_until: Date | null
  }> | null
  sessions?: SessionRow[]
  queries?: string[]
  insertedAttempts?: number
  insertedSessions?: { admin_id: string; token_hash: string; mfa_passed: boolean }[]
  auditRows?: unknown[][]
  deletedSessions?: string[]
  updatedUsers?: unknown[]
}

function makeFakeDb(state: FakeDbState = {}) {
  state.attemptsCount ??= 0
  state.insertedAttempts ??= 0
  state.insertedSessions ??= []
  state.auditRows ??= []
  state.deletedSessions ??= []
  state.updatedUsers ??= []
  state.queries ??= []
  state.sessions ??= []
  state.user =
    state.user === null
      ? null
      : {
          id: adminId,
          email,
          password_hash: passwordHash,
          totp_enabled: false,
          failed_attempts: 0,
          locked_until: null,
          ...state.user,
        }

  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ')
    state.queries!.push(query)
    if (query.includes('from auth_attempts') && query.includes('count(*)')) {
      return Promise.resolve([{ count: state.attemptsCount }])
    }
    if (query.includes('insert into auth_attempts')) {
      state.insertedAttempts! += 1
      return Promise.resolve([])
    }
    if (query.includes('from admin_users where email')) {
      return Promise.resolve(state.user ? [state.user] : [])
    }
    if (query.includes('update admin_users')) {
      state.updatedUsers!.push(values)
      return Promise.resolve([])
    }
    if (query.includes('insert into admin_sessions')) {
      const inserted = {
        admin_id: String(values[0]),
        token_hash: String(values[1]),
        mfa_passed: Boolean(values[2]),
      }
      state.insertedSessions!.push(inserted)
      state.sessions!.push({
        ...makeSessionRow(),
        admin_id: inserted.admin_id,
        token_hash: inserted.token_hash,
        mfa_passed: inserted.mfa_passed,
      })
      return Promise.resolve([{ id: sessionId }])
    }
    if (query.includes('select s.id, s.admin_id')) {
      return Promise.resolve(
        state.sessions!.filter(
          (s) => s.token_hash === values[0] && s.expires_at > new Date(),
        ),
      )
    }
    if (query.includes('update admin_sessions')) {
      const current = state.sessions!.find((s) => s.id === values[1])
      if (current) current.expires_at = new Date(String(values[0]))
      return Promise.resolve([])
    }
    if (query.includes('select id, admin_id from admin_sessions where token_hash')) {
      return Promise.resolve(
        state.sessions!
          .filter((s) => s.token_hash === values[0])
          .map((s) => ({ id: s.id, admin_id: s.admin_id })),
      )
    }
    if (query.includes('delete from admin_sessions')) {
      const id = String(values[0])
      state.deletedSessions!.push(id)
      state.sessions = state.sessions!.filter((s) => s.id !== id)
      return Promise.resolve([])
    }
    if (query.includes('insert into admin_audit_log')) {
      state.auditRows!.push(values)
      return Promise.resolve([])
    }
    return Promise.resolve([])
  }) as unknown

  const db = fn as never
  return Object.assign(db, { begin: (cb: (tx: unknown) => unknown) => cb(db) })
}

function makeApp(state: FakeDbState = {}) {
  const app = createApp({
    appOrigin: origin,
    db: makeFakeDb(state),
    hashPepper: pepper,
    sessionSecret: secret,
    secureCookie: false,
  })
  app.get(
    '/api/admin/_probe',
    requireAdmin({ db: makeFakeDb(state), sessionSecret: secret }),
    (c) => c.json({ ok: true, email: c.var.adminSession.email }),
  )
  return app
}

function postLogin(app: ReturnType<typeof createApp>, body: unknown = validBody, ip = clientIp) {
  return app.request('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

function getCookiePair(response: Response): string {
  const cookie = response.headers.get('set-cookie') ?? ''
  return cookie.split(';')[0] ?? ''
}

function makeSessionRow(overrides: Partial<SessionRow> = {}): SessionRow {
  return {
    id: sessionId,
    admin_id: adminId,
    email,
    totp_enabled: true,
    mfa_passed: false,
    token_hash: '',
    expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000),
    last_seen: new Date(),
    ...overrides,
  }
}

describe('autenticación de admin (F8.1)', () => {
  it('valida el cuerpo del login', async () => {
    const app = makeApp()
    expect((await postLogin(app, {})).status).toBe(400)
    expect((await postLogin(app, { email: 'no-es-email', password: 'x' })).status).toBe(400)
    const res = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: '{',
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_json' })
  })

  it('devuelve error genérico para email inexistente y registra el intento', async () => {
    const state: FakeDbState = { user: null }
    const res = await postLogin(makeApp(state))
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'invalid_credentials' })
    expect(state.insertedAttempts).toBe(1)
    expect(state.insertedSessions).toEqual([])
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('cuenta los fallos y bloquea la cuenta temporalmente con mensaje genérico', async () => {
    const state: FakeDbState = { user: { failed_attempts: 4 } }
    const res = await postLogin(makeApp(state), { email, password: 'incorrecta' })
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'invalid_credentials' })
    expect(state.updatedUsers?.length).toBe(1)
    expect(state.insertedAttempts).toBe(1)

    const lockedState: FakeDbState = {
      user: { failed_attempts: 5, locked_until: new Date(Date.now() + 10 * 60_000) },
    }
    const lockedRes = await postLogin(makeApp(lockedState))
    expect(lockedRes.status).toBe(401)
    expect(await lockedRes.json()).toEqual({ error: 'invalid_credentials' })
    expect(lockedState.insertedSessions).toEqual([])
  })

  it('limita los intentos por huella antes de consultar la cuenta', async () => {
    const state: FakeDbState = { attemptsCount: 10 }
    const res = await postLogin(makeApp(state))
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'too_many_attempts' })
    expect(state.updatedUsers).toEqual([])
    expect(state.insertedAttempts).toBe(0)
  })

  it('crea sesión parcial con cookie httpOnly, token hasheado y auditoría', async () => {
    const state: FakeDbState = { user: { failed_attempts: 3 } }
    const res = await postLogin(makeApp(state))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ mfa_required: true, mfa_enabled: false })

    const cookie = res.headers.get('set-cookie') ?? ''
    expect(cookie).toContain('mapa_admin_session=')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    expect(cookie).not.toContain('Secure')

    const token = getCookiePair(res).split('=')[1] ?? ''
    expect(token.length).toBeGreaterThanOrEqual(32)
    expect(state.insertedSessions).toHaveLength(1)
    expect(state.insertedSessions?.[0]).toEqual({
      admin_id: adminId,
      token_hash: sessionTokenHash(token, secret),
      mfa_passed: false,
    })
    expect(state.insertedSessions?.[0]?.token_hash).not.toBe(token)
    expect(state.queries?.some((q) => q.includes('set failed_attempts = 0'))).toBe(true)
    expect(state.auditRows).toHaveLength(1)
  })

  it('devuelve me solo con datos seguros y rechaza sesión ausente o vencida', async () => {
    const noCookie = await makeApp().request('/api/admin/me')
    expect(noCookie.status).toBe(401)
    expect(await noCookie.json()).toEqual({ error: 'unauthorized' })

    const state: FakeDbState = {}
    const app = makeApp(state)
    const login = await postLogin(app)
    const res = await app.request('/api/admin/me', {
      headers: { cookie: getCookiePair(login) },
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      id: adminId,
      email,
      mfa_enabled: true,
      mfa_passed: false,
    })

    state.sessions![0]!.expires_at = new Date(Date.now() - 60_000)
    expect((await app.request('/api/admin/me', {
      headers: { cookie: getCookiePair(login) },
    })).status).toBe(401)
  })

  it('exige sesión y MFA cumplido en requireAdmin', async () => {
    const state: FakeDbState = {}
    const app = makeApp(state)
    const login = await postLogin(app)
    const cookie = getCookiePair(login)

    expect((await app.request('/api/admin/_probe')).status).toBe(401)
    const partial = await app.request('/api/admin/_probe', { headers: { cookie } })
    expect(partial.status).toBe(403)
    expect(await partial.json()).toEqual({ error: 'mfa_required' })

    state.sessions![0]!.mfa_passed = true
    const full = await app.request('/api/admin/_probe', { headers: { cookie } })
    expect(full.status).toBe(200)
    expect(await full.json()).toEqual({ ok: true, email })
  })

  it('cierra la sesión en logout y limpia la cookie', async () => {
    const state: FakeDbState = {}
    const app = makeApp(state)
    const login = await postLogin(app)
    const cookie = getCookiePair(login)
    const res = await app.request('/api/admin/logout', {
      method: 'POST',
      headers: { origin, cookie },
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(state.deletedSessions).toEqual([sessionId])
    expect(state.auditRows).toHaveLength(2)
    expect(state.auditRows?.[1]?.[1]).toBe('logout')
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0')

    const anonymous = await makeApp().request('/api/admin/logout', {
      method: 'POST',
      headers: { origin },
    })
    expect(anonymous.status).toBe(200)
  })
})
