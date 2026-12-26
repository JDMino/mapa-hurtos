import { useQuery } from '@tanstack/react-query'
import type { ReportFilters } from '@mapa/shared'
import { DEFAULT_REPORT_FILTERS, fetchReports } from './reportsApi.ts'

export { DEFAULT_REPORT_FILTERS } from './reportsApi.ts'
export type { PublicReport, ReportsResponse } from './reportsApi.ts'

export function useReports(filters: ReportFilters = DEFAULT_REPORT_FILTERS) {
  return useQuery({
    queryKey: ['reports', filters],
    queryFn: ({ signal }) => fetchReports(filters, signal),
    staleTime: 60_000,
  })
}
