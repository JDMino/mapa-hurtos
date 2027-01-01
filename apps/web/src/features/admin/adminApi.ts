import type { CrimeType, ReportSource } from '@mapa/shared'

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
