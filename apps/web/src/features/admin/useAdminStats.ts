import { useQuery } from '@tanstack/react-query'
import { getAdminStats } from './adminApi.ts'

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: ({ signal }) => getAdminStats(signal),
    staleTime: 30_000,
  })
}
