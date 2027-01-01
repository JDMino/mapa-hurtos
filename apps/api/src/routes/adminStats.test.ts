import { describe, expect, it } from 'vitest'
import { CRIME_TYPES, REPORT_SOURCES } from '@mapa/shared'
import { createApp } from '../app.ts'
import { sessionTokenHash } from '../lib/session.ts'

const origin = 'http://localhost:5173'
const pepper = 'pepper-de-prueba-largo-12345'
const secret = 'secreto-de-sesion-de-prueba-largo-12345'
const adminId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-3333-4333-8333-333333333333'
const email = 'admin@ejemplo.com'
const token = 'token-de-prueba-de-estadisticas-largo-1234567890'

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

type StatsFixture = {
  summary: {
    total_reports: number
    reports_last_24h: number
    pending_reports: number
    flagged_reports: number
  }
  open_takedowns: number
  by_type: Array<{ crime_type: string; count: number }>
  by_source: Array<{ source: string; count: number }>
}

type FakeDbState = {
  sessions: SessionRow[]
  stats: StatsFixture
  queries: string[]
}

function makeState(overrides: Partial<StatsFixture> = {}): FakeDbState {
  return {
    sessions: [
      {
        id: sessionId,
        admin_id: adminId,
        email,
        totp_enabled: true,
        mfa_passed: true,
        token_hash: sessionTokenHash(token, secret),
        expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000),
        last_seen: new Date(),
      },
    ],
    stats: {
      summary: {
        total_reports: 7,
        reports_last_24h: 2,
        pending_reports: 1,
        flagged_reports: 3,
      },
      open_takedowns: 4,
      by_type: [
        { crime_type: 'robo_persona', count: 2 },
        { crime_type: 'comercio', count: 1 },
      ],
      by_source: [
        { source: 'citizen', count: 5 },
        { source: 'press', count: 2 },
      ],
      ...overrides,
    },
    queries: [],
  }
}

function makeFakeDb(state: FakeDbState) {
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ')
    state.queries.push(query)
    if (query.includes('select s.id, s.admin_id')) {
      return Promise.resolve(
        state.sessions.filter(
          (s) => s.token_hash === values[0] && s.expires_at > new Date(),
        ),
      )
    }
    if (query.includes('as total_reports')) {
      return Promise.resolve([state.stats.summary])
    }
    if (query.includes('as open_takedowns')) {
      return Promise.resolve([{ open_takedowns: state.stats.open_takedowns }])
    }
    if (query.includes('group by crime_type')) {
      return Promise.resolve(state.stats.by_type)
    }
    if (query.includes('group by source')) {
      return Promise.resolve(state.stats.by_source)
    }
    return Promise.resolve([])
  }) as never

  return fn as never
}

function makeApp(state: FakeDbState) {
  return createApp({
    appOrigin: origin,
    db: makeFakeDb(state),
    hashPepper: pepper,
    sessionSecret: secret,
    secureCookie: false,
  })
}

function getStats(app: ReturnType<typeof createApp>, cookie?: string) {
  const headers: Record<string, string> = {}
  if (cookie) headers.cookie = cookie
  return app.request('/api/admin/stats', { headers })
}

describe('estadísticas del dashboard admin (F8.6)', () => {
  it('exige sesión y MFA completo', async () => {
    const noSession = await getStats(makeApp(makeState()))
    expect(noSession.status).toBe(401)
    expect(await noSession.json()).toEqual({ error: 'unauthorized' })

    const partialState = makeState()
    partialState.sessions[0]!.mfa_passed = false
    const partial = await getStats(makeApp(partialState), `mapa_admin_session=${token}`)
    expect(partial.status).toBe(403)
    expect(await partial.json()).toEqual({ error: 'mfa_required' })
  })

  it('devuelve totales, bajas abiertas y desglose completo por tipo y fuente', async () => {
    const state = makeState({
      by_type: [{ crime_type: 'comercio', count: 3 }],
      by_source: [{ source: 'press', count: 2 }],
    })
    const res = await getStats(makeApp(state), `mapa_admin_session=${token}`)
    expect(res.status).toBe(200)

    const body = (await res.json()) as {
      total_reports: number
      reports_last_24h: number
      pending_reports: number
      flagged_reports: number
      open_takedowns: number
      by_type: Array<{ crime_type: string; count: number }>
      by_source: Array<{ source: string; count: number }>
    }

    expect(body.total_reports).toBe(7)
    expect(body.reports_last_24h).toBe(2)
    expect(body.pending_reports).toBe(1)
    expect(body.flagged_reports).toBe(3)
    expect(body.open_takedowns).toBe(4)
    expect(body.by_type).toEqual(
      CRIME_TYPES.map((crime_type) => ({
        crime_type,
        count: crime_type === 'comercio' ? 3 : 0,
      })),
    )
    expect(body.by_source).toEqual(
      REPORT_SOURCES.map((source) => ({
        source,
        count: source === 'press' ? 2 : 0,
      })),
    )
    expect(JSON.stringify(body)).not.toContain('email')
  })
})
