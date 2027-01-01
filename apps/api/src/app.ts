import { Hono } from 'hono'
import { getEnv } from './lib/env.ts'
import {
  bodyLimitMiddleware,
  onAppError,
  originCheckMiddleware,
  securityHeadersMiddleware,
} from './lib/middleware.ts'
import { registerAdminAuthRoutes } from './routes/admin/auth.ts'
import { registerAdminMfaRoutes } from './routes/admin/mfa.ts'
import { registerAdminReportsRoutes } from './routes/admin/reports.ts'
import { registerAdminStatsRoutes } from './routes/admin/stats.ts'
import { registerPublicRoutes } from './routes/public.ts'
import { registerTakedownRoutes } from './routes/takedowns.ts'
import { registerVoteRoutes } from './routes/votes.ts'
import type { SqlClient } from './lib/db.ts'
import type { TurnstileVerifier } from './lib/turnstile.ts'

export type AppOptions = {
  appOrigin?: string
  db?: SqlClient
  hashPepper?: string
  sessionSecret?: string
  secureCookie?: boolean
  totpEncKey?: string
  turnstileSecret?: string
  verifyTurnstile?: TurnstileVerifier
}

export function createApp(options: AppOptions = {}) {
  const appOrigin = options.appOrigin ?? getEnv().APP_ORIGIN
  const app = new Hono()

  app.use('*', securityHeadersMiddleware())
  app.use('*', bodyLimitMiddleware())
  app.use('*', originCheckMiddleware(appOrigin))

  app.onError(onAppError)

  app.get('/api/health', (c) => c.json({ status: 'ok' }))

  const routeDeps = {
    db: options.db,
    hashPepper: options.hashPepper,
    sessionSecret: options.sessionSecret,
    secureCookie: options.secureCookie,
    totpEncKey: options.totpEncKey,
    appOrigin,
    turnstileSecret: options.turnstileSecret,
    verifyTurnstile: options.verifyTurnstile,
  }
  registerPublicRoutes(app, routeDeps)
  registerVoteRoutes(app, routeDeps)
  registerTakedownRoutes(app, routeDeps)
  registerAdminAuthRoutes(app, routeDeps)
  registerAdminMfaRoutes(app, routeDeps)
  registerAdminReportsRoutes(app, routeDeps)
  registerAdminStatsRoutes(app, routeDeps)

  return app
}
