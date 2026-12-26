import { useQuery } from '@tanstack/react-query'
import { fetchSettings } from './settingsApi.ts'

export type { PublicSettings } from './settingsApi.ts'

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: ({ signal }) => fetchSettings(signal),
    staleTime: 60_000,
  })
}
