import { Hono } from 'hono'
import { getEnv } from './lib/env.ts'
import {
  bodyLimitMiddleware,
  onAppError,
  originCheckMiddleware,
  securityHeadersMiddleware,
} from './lib/middleware.ts'

export type AppOptions = {
  appOrigin?: string
}

export function createApp(options: AppOptions = {}) {
  const appOrigin = options.appOrigin ?? getEnv().APP_ORIGIN
  const app = new Hono()

  app.use('*', securityHeadersMiddleware())
  app.use('*', bodyLimitMiddleware())
  app.use('*', originCheckMiddleware(appOrigin))

  app.onError(onAppError)

  app.get('/api/health', (c) => c.json({ status: 'ok' }))

  return app
}
