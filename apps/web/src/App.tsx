import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { LngLat } from '@mapa/shared'
import MapView from './features/map/MapView.tsx'
import { MapOverlay } from './features/map/MapOverlay.tsx'
import { useUrlFilters } from './features/filters/useUrlFilters.ts'
import { toReportFilters } from './features/filters/urlFilters.ts'
import { ReportSheet } from './features/reports/ReportSheet.tsx'
import { useReports } from './features/reports/useReports.ts'
import { useSettings } from './features/settings/useSettings.ts'
import { TakedownSheet } from './features/takedowns/TakedownSheet.tsx'

type TakedownTarget = { reportId?: string } | null

export default function App() {
  const queryClient = useQueryClient()
  const { viewState, updateViewState } = useUrlFilters()
  const reportsQuery = useReports(toReportFilters(viewState))
  const settingsQuery = useSettings()
  const [isPicking, setIsPicking] = useState(false)
  const [reportPoint, setReportPoint] = useState<LngLat | null>(null)
  const [takedownTarget, setTakedownTarget] = useState<TakedownTarget>(null)

  const reports = reportsQuery.data?.items ?? []
  const reportCount = reportsQuery.data?.count ?? reports.length

  const handleReportButtonClick = () => {
    if (isPicking) {
      setIsPicking(false)
      return
    }
    setReportPoint(null)
    setIsPicking(true)
  }

  const handlePickLocation = (point: LngLat) => {
    setReportPoint(point)
    setIsPicking(false)
  }

  const handleCreated = () => {
    setReportPoint(null)
    void queryClient.invalidateQueries({ queryKey: ['reports'] })
  }

  return (
    <main className="relative h-svh w-full">
      <MapView
        className="h-full w-full"
        reports={reports}
        mode={viewState.vista}
        picking={isPicking}
        votingEnabled={settingsQuery.data?.voting_enabled ?? false}
        onPickLocation={handlePickLocation}
        onCancelPick={() => setIsPicking(false)}
        onVoted={() => void queryClient.invalidateQueries({ queryKey: ['reports'] })}
        onTakedownRequest={(reportId) => setTakedownTarget({ reportId })}
      />
      <MapOverlay
        viewState={viewState}
        onViewStateChange={updateViewState}
        onReportButtonClick={handleReportButtonClick}
        onTakedownClick={() => setTakedownTarget({})}
        reportingEnabled={settingsQuery.data?.reporting_enabled ?? false}
        settingsLoading={settingsQuery.isLoading}
        isPicking={isPicking}
        reportCount={reportsQuery.data ? reportCount : undefined}
        isLoading={reportsQuery.isLoading}
        isError={reportsQuery.isError}
        bannerText={settingsQuery.data?.banner_text ?? null}
      />
      {reportPoint ? (
        <ReportSheet
          point={reportPoint}
          onClose={() => setReportPoint(null)}
          onCreated={handleCreated}
        />
      ) : null}
      {takedownTarget ? (
        <TakedownSheet
          reportId={takedownTarget.reportId}
          onClose={() => setTakedownTarget(null)}
        />
      ) : null}
    </main>
  )
}
