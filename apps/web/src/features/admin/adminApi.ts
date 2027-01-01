import type {
  CrimeType,
  DenouncedStatus,
  Modus,
  OffendersCount,
  PlaceType,
  ReportSource,
  ReportStatus,
  StolenItem,
  TimeBand,
  ViolenceLevel,
} from '@mapa/shared'

export type AdminMe = {
  id: string
  email: string
  mfa_enabled: boolean
  mfa_passed: boolean
}

export type AdminStats = {
  total_reports: number
  reports_last_24h: number
  pending_reports: number
  flagged_reports: number
  open_takedowns: number
  by_type: Array<{ crime_type: CrimeType; count: number }>
  by_source: Array<{ source: ReportSource; count: number }>
}

export type AdminReport = {
  id: string
  lat: number
  lng: number
  crime_type: CrimeType
  stolen_item: StolenItem
  modus: Modus
  place_type: PlaceType
  offenders: OffendersCount
  violence: ViolenceLevel
  occurred_on: string
  time_band: TimeBand
  denounced: DenouncedStatus
  source: ReportSource
  source_url: string | null
  status: ReportStatus
  confirmations: number
  flags: number
  admin_note: string | null
  created_at: string
}

export type AdminReportsResponse = {
  items: AdminReport[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type AdminReportsQuery = {
  status?: ReportStatus
  tipo?: CrimeType
  source?: ReportSource
  from?: string
  to?: string
  q?: string
  page?: number
  pageSize?: number
}

export type ModerationStatus = 'visible' | 'hidden' | 'deleted'

export type AdminReportUpdateInput = {
  crime_type: CrimeType
  stolen_item: StolenItem
  modus: Modus
  place_type: PlaceType
  offenders: OffendersCount
  violence: ViolenceLevel
  occurred_on: string
  time_band: TimeBand
  denounced: DenouncedStatus
  status: ReportStatus
  admin_note: string | null
  lat: number
  lng: number
}

export function normalizeAdminNote(note: string): string | null {
  const trimmed = note.trim()
  return trimmed ? trimmed : null
}

export class AdminApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string) {
    super(code)
    this.name = 'AdminApiError'
    this.status = status
    this.code = code
  }
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function errorCode(body: unknown): string {
  if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
    return body.error
  }
  return 'unknown_error'
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  })
  const body = await parseJson(response)
  if (!response.ok) throw new AdminApiError(response.status, errorCode(body))
  return body as T
}

export function getAdminMe(): Promise<AdminMe> {
  return request<AdminMe>('/api/admin/me')
}

export function getAdminStats(signal?: AbortSignal): Promise<AdminStats> {
  return request<AdminStats>('/api/admin/stats', signal ? { signal } : undefined)
}

export function buildAdminReportsSearchParams(query: AdminReportsQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  if (query.tipo) params.set('tipo', query.tipo)
  if (query.source) params.set('source', query.source)
  if (query.from) params.set('from', query.from)
  if (query.to) params.set('to', query.to)
  if (query.q?.trim()) params.set('q', query.q.trim())
  if (query.page !== undefined) params.set('page', String(query.page))
  if (query.pageSize !== undefined) params.set('pageSize', String(query.pageSize))
  return params
}

export function getAdminReports(
  query: AdminReportsQuery,
  signal?: AbortSignal,
): Promise<AdminReportsResponse> {
  const params = buildAdminReportsSearchParams(query)
  return request<AdminReportsResponse>(
    `/api/admin/reports?${params.toString()}`,
    signal ? { signal } : undefined,
  )
}

export function updateAdminReportsStatus(
  ids: string[],
  status: ModerationStatus,
): Promise<{ updated: number; ids: string[] }> {
  return request<{ updated: number; ids: string[] }>('/api/admin/reports/status', {
    method: 'POST',
    body: JSON.stringify({ ids, status }),
  })
}

export function getAdminReport(id: string, signal?: AbortSignal): Promise<AdminReport> {
  return request<AdminReport>(
    `/api/admin/reports/${encodeURIComponent(id)}`,
    signal ? { signal } : undefined,
  )
}

export function updateAdminReport(
  id: string,
  input: AdminReportUpdateInput,
): Promise<AdminReport> {
  return request<AdminReport>(`/api/admin/reports/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function adminLogin(input: { email: string; password: string }) {
  return request<{ mfa_required: boolean; mfa_enabled: boolean }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function adminLogout() {
  return request<{ ok: true }>('/api/admin/logout', { method: 'POST', body: '{}' })
}

export function adminMfaVerify(code: string) {
  return request<{ ok: true }>('/api/admin/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ code }),
  })
}
