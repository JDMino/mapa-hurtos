import { useQuery } from '@tanstack/react-query'
import { getAdminReports } from './adminApi.ts'

export function useAdminPendingReports() {
  return useQuery({
    queryKey: ['admin', 'reports', 'pending'],
    queryFn: ({ signal }) =>
      getAdminReports({ status: 'pending', pageSize: 100 }, signal),
    staleTime: 10_000,
  })
}
