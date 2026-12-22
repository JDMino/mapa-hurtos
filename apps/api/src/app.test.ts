import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'

describe('API health', () => {
  it('responds with ok on GET /api/health', async () => {
    const app = createApp()
    const response = await app.request('/api/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })
})
