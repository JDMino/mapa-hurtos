import { getEnv } from './env.ts'

export type TurnstileVerifier = (token: string, ip: string | undefined) => Promise<boolean>

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export function createTurnstileVerifier(
  secret?: string,
  fetchImpl: typeof fetch = fetch,
): TurnstileVerifier {
  return async (token, ip) => {
    const key = secret ?? getEnv().TURNSTILE_SECRET
    if (!key) return false

    const body = new URLSearchParams({ secret: key, response: token })
    if (ip) body.set('remoteip', ip)

    try {
      const res = await fetchImpl(SITEVERIFY_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) return false
      const data = (await res.json()) as { success?: unknown }
      // Con claves de prueba Cloudflare devuelve hostname "example.com": no comparar hostname.
      return data.success === true
    } catch {
      return false
    }
  }
}
