import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'

describe('API health', () => {
  it('responds with ok on GET /api/health', async () => {
    const app = createApp({ appOrigin: 'http://localhost:5173' })
    const response = await app.request('/api/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
  })
})
