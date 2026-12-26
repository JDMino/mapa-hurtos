import type { ReportFilters } from '@mapa/shared'

export type PublicReport = {
  id: string
  lat: number
  lng: number
  crime_type: string
  stolen_item: string
  modus: string
  place_type: string
  offenders: string
  violence: string
  occurred_on: string
  time_band: string
  denounced: string
  source: string
  source_url: string | null
  confirmations: number
  weight: number
}

export type ReportsResponse = {
  items: PublicReport[]
  count: number
}

export const DEFAULT_REPORT_FILTERS: ReportFilters = {
  dias: 30,
  tipos: [],
}

export function buildReportsSearchParams(filters: ReportFilters): URLSearchParams {
  const params = new URLSearchParams()
  params.set('dias', String(filters.dias))

  if (filters.tipos.length > 0) {
    params.set('tipos', filters.tipos.join(','))
  }
  if (filters.franja) {
    params.set('franja', filters.franja)
  }
  if (filters.violencia) {
    params.set('violencia', filters.violencia)
  }

  return params
}

export async function fetchReports(
  filters: ReportFilters,
  signal?: AbortSignal,
): Promise<ReportsResponse> {
  const params = buildReportsSearchParams(filters)
  const response = await fetch(`/api/reports?${params.toString()}`, { signal })

  if (!response.ok) {
    throw new Error(`No se pudieron cargar los reportes (${response.status})`)
  }

  return (await response.json()) as ReportsResponse
}
