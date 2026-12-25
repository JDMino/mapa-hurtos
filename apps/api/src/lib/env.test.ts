import { describe, expect, it } from 'vitest'
import { loadEnv, resetEnvForTests } from './env.ts'

const base = {
  DATABASE_URL: 'postgres://mapa_app:secret@localhost:5432/mapa_hurtos_dev',
  HASH_PEPPER: 'pepper-aleatorio-largo-123456',
  SESSION_SECRET: 'session-secret-largo-123456',
  TOTP_ENC_KEY: 'dG90cC1lbmMta2V5LWJhc2U2NA==',
  INTERNAL_JOB_KEY: 'job-key-aleatorio-largo-123456',
  APP_ORIGIN: 'http://localhost:5173',
  PORT: '8787',
}

describe('loadEnv', () => {
  it('parsea un entorno válido y aplica defaults', () => {
    resetEnvForTests()
    const env = loadEnv(base)
    expect(env.DATABASE_URL).toBe(base.DATABASE_URL)
    expect(env.PORT).toBe(8787)
    expect(env.APP_ORIGIN).toBe('http://localhost:5173')
  })

  it('falla con mensaje claro si falta una variable requerida', () => {
    resetEnvForTests()
    const bad = { ...base } as Record<string, string | undefined>
    delete bad.DATABASE_URL
    delete bad.SESSION_SECRET

    expect(() => loadEnv(bad as NodeJS.ProcessEnv)).toThrow(/Configuración de entorno inválida/)
    expect(() => loadEnv(bad as NodeJS.ProcessEnv)).toThrow(/DATABASE_URL/)
    expect(() => loadEnv(bad as NodeJS.ProcessEnv)).toThrow(/SESSION_SECRET/)
  })

  it('rechaza APP_ORIGIN inválido', () => {
    resetEnvForTests()
    const bad = { ...base, APP_ORIGIN: 'no-es-url' }
    expect(() => loadEnv(bad)).toThrow(/APP_ORIGIN/)
  })
})
