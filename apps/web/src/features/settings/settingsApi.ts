export type PublicSettings = {
  reporting_enabled: boolean
  voting_enabled: boolean
  banner_text: string | null
}

export async function fetchSettings(signal?: AbortSignal): Promise<PublicSettings> {
  const response = await fetch('/api/settings', { signal })

  if (!response.ok) {
    throw new Error(`No se pudo cargar la configuracion (${response.status})`)
  }

  return (await response.json()) as PublicSettings
}
