import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es requerida'),
  DATABASE_URL_OWNER: z.string().min(1).optional(),
  DATABASE_URL_TEST: z.string().min(1).optional(),
  DATABASE_URL_OWNER_TEST: z.string().min(1).optional(),
  HASH_PEPPER: z.string().min(16, 'HASH_PEPPER debe ser un valor aleatorio largo'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET debe ser un valor aleatorio largo'),
  TOTP_ENC_KEY: z.string().min(1, 'TOTP_ENC_KEY es requerida'),
  TURNSTILE_SECRET: z.string().min(1).optional(),
  VITE_TURNSTILE_SITEKEY: z.string().min(1).optional(),
  VITE_MAPTILER_KEY: z.string().min(1).optional(),
  INTERNAL_JOB_KEY: z.string().min(16, 'INTERNAL_JOB_KEY debe ser un valor aleatorio largo'),
  APP_ORIGIN: z.url('APP_ORIGIN debe ser una URL válida (ej: http://localhost:5173)'),
  PORT: z.coerce.number().int().positive().default(8787),
})

export type Env = z.infer<typeof envSchema>

let cachedEnv: Env | undefined

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source)
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n')
    throw new Error(`Configuración de entorno inválida:\n${details}`)
  }

  cachedEnv = parsed.data
  return parsed.data
}

export function getEnv(): Env {
  if (!cachedEnv) {
    return loadEnv()
  }
  return cachedEnv
}

export function resetEnvForTests(): void {
  cachedEnv = undefined
}
