import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'

const origin = 'http://localhost:5173'

function makeApp() {
  const app = createApp({ appOrigin: origin })
  app.post('/api/echo', async (c) => c.json(await c.req.json()))
  app.get('/api/boom', () => {
    throw new Error('secret db detail')
  })
  return app
}

describe('API middlewares', () => {
  it('agrega cabeceras de seguridad y no-store', async () => {
    const res = await makeApp().request('/api/health')
    expect(res.status).toBe(200)
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-frame-options')).toBe('DENY')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('rechaza POST sin Origin permitido', async () => {
    const res = await makeApp().request('/api/echo', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ a: 1 }),
    })
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'forbidden_origin' })
  })

  it('rechaza POST con Origin distinto', async () => {
    const res = await makeApp().request('/api/echo', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://evil.test' },
      body: JSON.stringify({ a: 1 }),
    })
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'forbidden_origin' })
  })

  it('acepta POST con Origin permitido', async () => {
    const res = await makeApp().request('/api/echo', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({ ok: true }),
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('rechaza cuerpo mayor al límite', async () => {
    const big = 'x'.repeat(20 * 1024)
    const res = await makeApp().request('/api/echo', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({ big }),
    })
    expect(res.status).toBe(413)
    expect(await res.json()).toEqual({ error: 'payload_too_large' })
  })

  it('enmascara errores internos sin filtrar detalles', async () => {
    const res = await makeApp().request('/api/boom')
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'internal_error' })
  })
})
