import { Hono } from 'hono'
import { getEnv } from './lib/env.ts'
import {
  bodyLimitMiddleware,
  onAppError,
  originCheckMiddleware,
  securityHeadersMiddleware,
} from './lib/middleware.ts'
import { registerPublicRoutes } from './routes/public.ts'
import { registerTakedownRoutes } from './routes/takedowns.ts'
import { registerVoteRoutes } from './routes/votes.ts'
import type { SqlClient } from './lib/db.ts'
import type { TurnstileVerifier } from './lib/turnstile.ts'

export type AppOptions = {
  appOrigin?: string
  db?: SqlClient
  hashPepper?: string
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
    turnstileSecret: options.turnstileSecret,
    verifyTurnstile: options.verifyTurnstile,
  }
  registerPublicRoutes(app, routeDeps)
  registerVoteRoutes(app, routeDeps)
  registerTakedownRoutes(app, routeDeps)

  return app
}
