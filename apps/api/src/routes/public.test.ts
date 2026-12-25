import { describe, expect, it } from 'vitest'
import { createApp } from '../app.ts'

type Row = Record<string, unknown>

function makeFakeDb(options: { settingsRow?: Row | null; reportRows?: Row[]; lastCall?: { args: unknown[] } }) {
  const fn = ((strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.join(' ')
    if (options.lastCall) options.lastCall.args = values
    if (query.includes('from public_settings')) {
      return Promise.resolve(options.settingsRow === null ? [] : [options.settingsRow ?? {
        reporting_enabled: true,
        voting_enabled: true,
        banner_text: null,
      }])
    }
    if (query.includes('reports_in_range')) {
      return Promise.resolve(options.reportRows ?? [])
    }
    return Promise.resolve([])
  }) as unknown
  return fn as never
}

const baseReport = {
  id: '11111111-1111-4111-8111-111111111111',
  lat: -27.4605,
  lng: -58.984,
  crime_type: 'robo_persona',
  stolen_item: 'celular',
  modus: 'a_pie',
  place_type: 'via_publica',
  offenders: '2',
  violence: 'sin_violencia',
  occurred_on: '2026-12-20',
  time_band: 'noche',
  denounced: 'no',
  source: 'citizen',
  source_url: null,
  confirmations: 1,
  weight: 0.75,
}

describe('public routes', () => {
  it('GET /api/settings devuelve solo campos publicos', async () => {
    const app = createApp({
      appOrigin: 'http://localhost:5173',
      db: makeFakeDb({
        settingsRow: {
          reporting_enabled: true,
          voting_enabled: false,
          banner_text: 'Aviso',
          // extra field should not leak if present
          secret: 'nope',
        },
      }),
    })

    const res = await app.request('/api/settings')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      reporting_enabled: true,
      voting_enabled: false,
      banner_text: 'Aviso',
    })
  })

  it('GET /api/reports valida filtros', async () => {
    const app = createApp({ appOrigin: 'http://localhost:5173', db: makeFakeDb({}) })
    const res = await app.request('/api/reports?dias=0')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'invalid_filters' })
  })

  it('GET /api/reports rechaza tipo invalido', async () => {
    const app = createApp({ appOrigin: 'http://localhost:5173', db: makeFakeDb({}) })
    const res = await app.request('/api/reports?tipos=robo_persona,no_existe')
    expect(res.status).toBe(400)
  })

  it('GET /api/reports devuelve lista blanca y pasa filtros a reports_in_range', async () => {
    const capture: { args: unknown[] } = { args: [] }
    const app = createApp({
      appOrigin: 'http://localhost:5173',
      db: makeFakeDb({
        lastCall: capture,
        reportRows: [{
          ...baseReport,
          reporter_hash: 'SECRET',
          admin_note: 'SECRET',
        }],
      }),
    })

    const res = await app.request('/api/reports?dias=7&tipos=robo_persona,comercio&franja=noche&violencia=con_arma')
    expect(res.status).toBe(200)
    const body = await res.json() as { items: Record<string, unknown>[]; count: number }
    expect(body.count).toBe(1)
    expect(body.items[0]).toEqual(baseReport)
    expect(body.items[0]).not.toHaveProperty('reporter_hash')
    expect(body.items[0]).not.toHaveProperty('admin_note')
    expect(capture.args).toEqual([7, ['robo_persona', 'comercio'], 'noche', 'con_arma'])
  })

  it('GET /api/reports usa defaults cuando no hay filtros', async () => {
    const capture: { args: unknown[] } = { args: [] }
    const app = createApp({
      appOrigin: 'http://localhost:5173',
      db: makeFakeDb({ lastCall: capture, reportRows: [] }),
    })

    const res = await app.request('/api/reports')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ items: [], count: 0 })
    expect(capture.args).toEqual([30, null, null, null])
  })
})
