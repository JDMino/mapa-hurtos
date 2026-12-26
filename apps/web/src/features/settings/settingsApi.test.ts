import { describe, expect, it, vi } from 'vitest'
import { fetchSettings } from './settingsApi.ts'

describe('settingsApi', () => {
  it('consulta /api/settings y devuelve la configuracion publica', async () => {
    const payload = { reporting_enabled: true, voting_enabled: true, banner_text: 'Aviso' }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(payload),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchSettings()

    expect(fetchMock).toHaveBeenCalledWith('/api/settings', { signal: undefined })
    expect(result).toEqual(payload)

    vi.unstubAllGlobals()
  })

  it('lanza error cuando la API falla', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 })
    vi.stubGlobal('fetch', fetchMock)

    await expect(fetchSettings()).rejects.toThrow('No se pudo cargar la configuracion (500)')

    vi.unstubAllGlobals()
  })
})
