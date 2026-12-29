import type { TakedownInput } from '@mapa/shared'

export type TakedownErrorCode =
  | 'invalid_json'
  | 'invalid_body'
  | 'captcha_failed'
  | 'rate_limited'
  | 'report_not_found'
  | 'internal_error'
  | 'network_error'

export class TakedownError extends Error {
  readonly code: TakedownErrorCode
  readonly status: number

  constructor(code: TakedownErrorCode, status: number) {
    super(code)
    this.name = 'TakedownError'
    this.code = code
    this.status = status
  }
}

export function takedownErrorMessage(code: TakedownErrorCode): string {
  switch (code) {
    case 'rate_limited':
      return 'Llegaste al límite diario de solicitudes. Probá de nuevo mañana.'
    case 'report_not_found':
      return 'Este reporte ya no está disponible. Podés enviar una solicitud general.'
    case 'captcha_failed':
      return 'No se pudo verificar la seguridad de la solicitud. Probá de nuevo en unos segundos.'
    case 'network_error':
      return 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.'
    case 'invalid_body':
    case 'invalid_json':
      return 'Revisá los datos ingresados y probá de nuevo.'
    default:
      return 'No se pudo enviar la solicitud. Probá de nuevo en unos minutos.'
  }
}

const KNOWN_CODES = new Set<TakedownErrorCode>([
  'invalid_json',
  'invalid_body',
  'captcha_failed',
  'rate_limited',
  'report_not_found',
  'internal_error',
])

export async function submitTakedown(input: TakedownInput): Promise<void> {
  let response: Response
  try {
    response = await fetch('/api/takedowns', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    })
  } catch {
    throw new TakedownError('network_error', 0)
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: unknown }
    const code =
      typeof data.error === 'string' && KNOWN_CODES.has(data.error as TakedownErrorCode)
        ? (data.error as TakedownErrorCode)
        : 'internal_error'
    throw new TakedownError(code, response.status)
  }
}
