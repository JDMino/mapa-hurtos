import { Hono } from 'hono'
import { getEnv } from './lib/env.ts'
import {
  bodyLimitMiddleware,
  onAppError,
  originCheckMiddleware,
  securityHeadersMiddleware,
} from './lib/middleware.ts'
import { registerPublicRoutes } from './routes/public.ts'
import type { SqlClient } from './lib/db.ts'

export type AppOptions = {
  appOrigin?: string
  db?: SqlClient
}

export function createApp(options: AppOptions = {}) {
  const appOrigin = options.appOrigin ?? getEnv().APP_ORIGIN
  const app = new Hono()

  app.use('*', securityHeadersMiddleware())
  app.use('*', bodyLimitMiddleware())
  app.use('*', originCheckMiddleware(appOrigin))

  app.onError(onAppError)

  app.get('/api/health', (c) => c.json({ status: 'ok' }))

  registerPublicRoutes(app, options.db)

  return app
}
