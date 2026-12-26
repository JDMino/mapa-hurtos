import { useState } from 'react'
import MapView from './features/map/MapView.tsx'
import { MapOverlay } from './features/map/MapOverlay.tsx'
import { DEFAULT_MAP_VIEW_MODE, type MapViewMode } from './features/map/mapViewMode.ts'
import { useReports } from './features/reports/useReports.ts'
import { useSettings } from './features/settings/useSettings.ts'

export default function App() {
  const reportsQuery = useReports()
  const settingsQuery = useSettings()
  const [mode, setMode] = useState<MapViewMode>(DEFAULT_MAP_VIEW_MODE)

  const reports = reportsQuery.data?.items ?? []
  const reportCount = reportsQuery.data?.count ?? reports.length

  return (
    <main className="relative h-svh w-full">
      <MapView className="h-full w-full" reports={reports} mode={mode} />
      <MapOverlay
        mode={mode}
        onModeChange={setMode}
        reportCount={reportsQuery.data ? reportCount : undefined}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
        bannerText={settingsQuery.data?.banner_text ?? null}
      />
    </main>
  )
}
