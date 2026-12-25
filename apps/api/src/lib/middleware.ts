import { bodyLimit } from 'hono/body-limit'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { isAllowedOrigin, isMutatingMethod, securityHeaders } from './security.ts'

export function securityHeadersMiddleware() {
  return createMiddleware(async (c, next) => {
    await next()
    for (const [key, value] of Object.entries(securityHeaders())) {
      c.header(key, value)
    }
  })
}

export function originCheckMiddleware(appOrigin: string) {
  return createMiddleware(async (c, next) => {
    if (isMutatingMethod(c.req.method)) {
      const origin = c.req.header('origin')
      if (!isAllowedOrigin(origin, appOrigin)) {
        return c.json({ error: 'forbidden_origin' }, 403)
      }
    }
    await next()
  })
}

export function bodyLimitMiddleware(maxBytes = 16 * 1024) {
  return bodyLimit({
    maxSize: maxBytes,
    onError: (c) => c.json({ error: 'payload_too_large' }, 413),
  })
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(securityHeaders())) {
    headers.set(key, value)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export function onAppError(err: Error): Response {
  if (err instanceof HTTPException) {
    const status = err.status
    if (status >= 500) {
      return withSecurityHeaders(Response.json({ error: 'internal_error' }, { status }))
    }
    const message = err.message && status < 500 ? err.message : 'bad_request'
    const safe = /^[a-z0-9_]+$/.test(message) ? message : 'bad_request'
    return withSecurityHeaders(Response.json({ error: safe }, { status }))
  }

  if (err instanceof SyntaxError) {
    return withSecurityHeaders(Response.json({ error: 'invalid_json' }, { status: 400 }))
  }

  // No registrar IP ni cuerpos; log mínimo (sin mensaje que pueda contener datos).
  console.error(`[api] internal_error name=${err.name}`)
  return withSecurityHeaders(Response.json({ error: 'internal_error' }, { status: 500 }))
}
