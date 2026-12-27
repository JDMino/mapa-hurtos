import MapView from './features/map/MapView.tsx'
import { MapOverlay } from './features/map/MapOverlay.tsx'
import { useUrlFilters } from './features/filters/useUrlFilters.ts'
import { toReportFilters } from './features/filters/urlFilters.ts'
import { useReports } from './features/reports/useReports.ts'
import { useSettings } from './features/settings/useSettings.ts'

export default function App() {
  const { viewState, updateViewState } = useUrlFilters()
  const reportsQuery = useReports(toReportFilters(viewState))
  const settingsQuery = useSettings()

  const reports = reportsQuery.data?.items ?? []
  const reportCount = reportsQuery.data?.count ?? reports.length

  return (
    <main className="relative h-svh w-full">
      <MapView className="h-full w-full" reports={reports} mode={viewState.vista} />
      <MapOverlay
        mode={viewState.vista}
        onModeChange={(vista) => updateViewState({ vista })}
        reportCount={reportsQuery.data ? reportCount : undefined}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
        bannerText={settingsQuery.data?.banner_text ?? null}
      />
    </main>
  )
}
