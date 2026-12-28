import type { CreateReportInput } from '@mapa/shared'

export type CreateReportErrorCode =
  | 'invalid_json'
  | 'invalid_body'
  | 'reporting_paused'
  | 'captcha_failed'
  | 'rate_limited'
  | 'outside_geofence'
  | 'invalid_date'
  | 'internal_error'
  | 'network_error'

export class CreateReportError extends Error {
  readonly code: CreateReportErrorCode
  readonly status: number

  constructor(code: CreateReportErrorCode, status: number) {
    super(code)
    this.name = 'CreateReportError'
    this.code = code
    this.status = status
  }
}

export function reportErrorMessage(code: CreateReportErrorCode): string {
  switch (code) {
    case 'rate_limited':
      return 'Llegaste al límite diario de reportes. Probá de nuevo mañana.'
    case 'reporting_paused':
      return 'Los reportes están pausados en este momento. Probá más tarde.'
    case 'outside_geofence':
      return 'Esa ubicación queda fuera de Gran Resistencia. Elegí otro punto en el mapa.'
    case 'invalid_date':
      return 'La fecha elegida está fuera del período permitido. Elegí otra opción.'
    case 'captcha_failed':
      return 'No se pudo verificar la seguridad del formulario. Probá de nuevo en unos segundos.'
    case 'network_error':
      return 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.'
    case 'invalid_body':
    case 'invalid_json':
      return 'Faltan datos o algún valor no es válido. Revisá el formulario e intentá de nuevo.'
    default:
      return 'No se pudo enviar el reporte. Probá de nuevo en unos minutos.'
  }
}

const KNOWN_CODES = new Set<CreateReportErrorCode>([
  'invalid_json',
  'invalid_body',
  'reporting_paused',
  'captcha_failed',
  'rate_limited',
  'outside_geofence',
  'invalid_date',
  'internal_error',
])

export async function createReport(payload: CreateReportInput): Promise<{ id: string }> {
  let response: Response
  try {
    response = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new CreateReportError('network_error', 0)
  }

  const data = (await response.json().catch(() => ({}))) as { id?: unknown; error?: unknown }
  if (!response.ok) {
    const code =
      typeof data.error === 'string' && KNOWN_CODES.has(data.error as CreateReportErrorCode)
        ? (data.error as CreateReportErrorCode)
        : 'internal_error'
    throw new CreateReportError(code, response.status)
  }
  if (typeof data.id !== 'string') {
    throw new CreateReportError('internal_error', response.status)
  }
  return { id: data.id }
}
