import { useQuery } from '@tanstack/react-query'
import { getAdminReports, type AdminReportsQuery } from './adminApi.ts'

export function useAdminReports(query: AdminReportsQuery) {
  return useQuery({
    queryKey: ['admin', 'reports', query],
    queryFn: ({ signal }) => getAdminReports(query, signal),
    staleTime: 10_000,
  })
}
