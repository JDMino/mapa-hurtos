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
