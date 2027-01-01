import { useQuery } from '@tanstack/react-query'
import { AdminApiError, getAdminMe } from './adminApi.ts'

export function useAdminMe() {
  return useQuery({
    queryKey: ['admin', 'me'],
    queryFn: getAdminMe,
    retry: (failureCount, error) => {
      if (error instanceof AdminApiError && error.status === 401) return false
      return failureCount < 1
    },
    staleTime: 30_000,
  })
}
