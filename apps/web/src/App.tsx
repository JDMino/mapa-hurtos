import { useState } from 'react'
import MapView from './features/map/MapView.tsx'
import { MapOverlay } from './features/map/MapOverlay.tsx'
import { DEFAULT_MAP_VIEW_MODE, type MapViewMode } from './features/map/mapViewMode.ts'
import { useReports } from './features/reports/useReports.ts'

export default function App() {
  const { data } = useReports()
  const [mode, setMode] = useState<MapViewMode>(DEFAULT_MAP_VIEW_MODE)

  return (
    <main className="relative h-svh w-full">
      <MapView className="h-full w-full" reports={data?.items ?? []} mode={mode} />
      <MapOverlay mode={mode} onModeChange={setMode} />
    </main>
  )
}
