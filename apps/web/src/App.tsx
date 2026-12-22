import { useQuery } from '@tanstack/react-query'

interface HealthResponse {
  status: string
}

async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch('/api/health')
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }
  return (await response.json()) as HealthResponse
}

export default function App() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
  })

  return (
    <main className="grid min-h-svh place-items-center p-6">
      {isPending ? (
        <p>Cargando…</p>
      ) : isError ? (
        <p role="alert">No se pudo conectar con la API.</p>
      ) : (
        <h1 className="text-2xl font-semibold">
          {data.status === 'ok' ? 'API OK' : 'API no disponible'}
        </h1>
      )}
    </main>
  )
}
