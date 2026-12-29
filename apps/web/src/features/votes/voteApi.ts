import type { VoteInput, VoteKind } from '@mapa/shared'

export type VoteErrorCode =
  | 'invalid_json'
  | 'invalid_body'
  | 'voting_paused'
  | 'captcha_failed'
  | 'rate_limited'
  | 'report_not_found'
  | 'already_voted'
  | 'internal_error'
  | 'network_error'

export class VoteError extends Error {
  readonly code: VoteErrorCode
  readonly status: number

  constructor(code: VoteErrorCode, status: number) {
    super(code)
    this.name = 'VoteError'
    this.code = code
    this.status = status
  }
}

export function voteErrorMessage(code: VoteErrorCode): string {
  switch (code) {
    case 'voting_paused':
      return 'Los votos están pausados en este momento. Probá más tarde.'
    case 'rate_limited':
      return 'Llegaste al límite diario de votos. Probá de nuevo mañana.'
    case 'already_voted':
      return 'Ya votaste este reporte desde este dispositivo.'
    case 'report_not_found':
      return 'Este reporte ya no está disponible para votar.'
    case 'captcha_failed':
      return 'No se pudo verificar la seguridad del voto. Probá de nuevo en unos segundos.'
    case 'network_error':
      return 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.'
    case 'invalid_body':
    case 'invalid_json':
      return 'No se pudo registrar el voto. Probá de nuevo.'
    default:
      return 'No se pudo registrar el voto. Probá de nuevo en unos minutos.'
  }
}

const KNOWN_CODES = new Set<VoteErrorCode>([
  'invalid_json',
  'invalid_body',
  'voting_paused',
  'captcha_failed',
  'rate_limited',
  'report_not_found',
  'already_voted',
  'internal_error',
])

export async function submitVote(
  reportId: string,
  kind: VoteKind,
  turnstileToken: string,
): Promise<void> {
  const payload: VoteInput = { kind, turnstileToken }
  let response: Response
  try {
    response = await fetch(`/api/reports/${encodeURIComponent(reportId)}/vote`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new VoteError('network_error', 0)
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: unknown }
    const code =
      typeof data.error === 'string' && KNOWN_CODES.has(data.error as VoteErrorCode)
        ? (data.error as VoteErrorCode)
        : 'internal_error'
    throw new VoteError(code, response.status)
  }
}

// Solo UX: no es prueba de identidad ni reemplaza el control del servidor.
function voteStorageKey(reportId: string): string {
  return `mapa:vote:${reportId}`
}

export function readLocalVote(reportId: string): VoteKind | null {
  try {
    const value = window.localStorage.getItem(voteStorageKey(reportId))
    return value === 'confirm' || value === 'flag' ? value : null
  } catch {
    return null
  }
}

export function saveLocalVote(reportId: string, kind: VoteKind): void {
  try {
    window.localStorage.setItem(voteStorageKey(reportId), kind)
  } catch {
    // Si el almacenamiento no está disponible, el voto igual se registró en la API.
  }
}
